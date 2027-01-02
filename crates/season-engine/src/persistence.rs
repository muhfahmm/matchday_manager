use crate::{run_skip, validate_request, Progress, SeasonRequest, SeasonSkipPlan, SkipError};
use serde::{Deserialize, Serialize};
use std::fs::{self, OpenOptions};
use std::io::Write;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckpointManifest {
    pub format_version: u32,
    pub career_id: String,
    pub save_revision: u64,
    pub season_year: u16,
    pub run_id: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CheckpointRecord {
    pub manifest: CheckpointManifest,
    pub plan: SeasonSkipPlan,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct CheckpointRecordRef<'a> {
    manifest: CheckpointManifest,
    plan: &'a SeasonSkipPlan,
}

pub fn run_and_commit_skip(
    career_saves_root: &Path,
    request: SeasonRequest,
    database_revision: u64,
    run_id: &str,
    cancelled: &AtomicBool,
    report_progress: impl FnMut(Progress),
) -> Result<(SeasonSkipPlan, PathBuf), String> {
    let career_id = request.career_id.clone();
    let save_revision = request.save_revision;
    let season_year = request.season_year;
    let seed = request.seed;
    let plan = run_skip(request, cancelled, report_progress).map_err(|error| error.to_string())?;
    let checkpoint_path = commit_checkpoint_for_identity(
        career_saves_root,
        &career_id,
        save_revision,
        season_year,
        seed,
        &plan,
        database_revision,
        run_id,
        cancelled,
    )?;
    Ok((plan, checkpoint_path))
}

pub fn commit_checkpoint(
    career_saves_root: &Path,
    request: &SeasonRequest,
    plan: &SeasonSkipPlan,
    database_revision: u64,
    run_id: &str,
    cancelled: &AtomicBool,
) -> Result<PathBuf, String> {
    validate_request(request).map_err(|error| error.to_string())?;
    if request.save_revision != database_revision {
        return Err(format!(
            "Career revision mismatch: request={}, database={database_revision}.",
            request.save_revision
        ));
    }
    commit_checkpoint_for_identity(
        career_saves_root,
        &request.career_id,
        request.save_revision,
        request.season_year,
        request.seed,
        plan,
        database_revision,
        run_id,
        cancelled,
    )
}

fn commit_checkpoint_for_identity(
    career_saves_root: &Path,
    career_id: &str,
    save_revision: u64,
    season_year: u16,
    seed: u32,
    plan: &SeasonSkipPlan,
    database_revision: u64,
    run_id: &str,
    cancelled: &AtomicBool,
) -> Result<PathBuf, String> {
    if save_revision != database_revision {
        return Err(format!(
            "Career revision mismatch: request={save_revision}, database={database_revision}."
        ));
    }
    if plan.career_id != career_id
        || plan.save_revision != save_revision
        || plan.season_year != season_year
        || plan.seed != seed
    {
        return Err("Season plan does not match its source career snapshot.".to_owned());
    }
    validate_run_id(run_id)?;
    check_cancelled(cancelled)?;
    validate_existing_manifest(career_saves_root, career_id, save_revision)?;

    let save_directory = career_saves_root.join(career_id);
    let checkpoint_directory = save_directory.join("engine-checkpoints");
    fs::create_dir_all(&checkpoint_directory)
        .map_err(|error| format!("Could not create season checkpoint directory: {error}"))?;
    if let Err(error) = check_cancelled(cancelled) {
        return Err(error);
    }

    let destination = checkpoint_directory.join(format!("{run_id}.json"));
    let temporary = checkpoint_directory.join(format!(".{run_id}.{}.tmp", std::process::id()));
    let manifest = CheckpointManifest {
        format_version: 1,
        career_id: career_id.to_owned(),
        save_revision,
        season_year,
        run_id: run_id.to_owned(),
    };
    let record = CheckpointRecordRef { manifest, plan };
    let serialized = serde_json::to_vec(&record)
        .map_err(|error| format!("Could not encode season checkpoint: {error}"))?;

    let mut file = OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&temporary)
        .map_err(|error| format!("Could not create temporary season checkpoint: {error}"))?;
    let write_result = file.write_all(&serialized).and_then(|()| file.sync_all());
    drop(file);
    if let Err(error) = write_result {
        return Err(cleanup_failed_write(
            &temporary,
            format!("Could not commit season checkpoint: {error}"),
        ));
    }
    if let Err(error) = check_cancelled(cancelled) {
        return Err(cleanup_failed_write(
            &temporary,
            format!("Could not commit season checkpoint: {error}"),
        ));
    }
    if let Err(error) = fs::rename(&temporary, &destination) {
        return Err(cleanup_failed_write(
            &temporary,
            format!("Could not commit season checkpoint: {error}"),
        ));
    }
    sync_directory(&checkpoint_directory)?;
    Ok(destination)
}

fn cleanup_failed_write(temporary: &Path, error: String) -> String {
    match fs::remove_file(temporary) {
        Ok(()) => error,
        Err(cleanup_error) if cleanup_error.kind() == std::io::ErrorKind::NotFound => error,
        Err(cleanup_error) => format!(
            "{error}; additionally could not remove temporary checkpoint {}: {cleanup_error}",
            temporary.display()
        ),
    }
}

fn validate_existing_manifest(
    root: &Path,
    career_id: &str,
    save_revision: u64,
) -> Result<(), String> {
    let path = root.join(career_id).join("manifest.json");
    let manifest_bytes = match fs::read(&path) {
        Ok(bytes) => bytes,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            return Err(format!(
                "Career save manifest is missing for {}.",
                career_id
            ));
        }
        Err(error) => return Err(format!("Could not read career save manifest: {error}")),
    };
    let manifest: SaveManifest = serde_json::from_slice(&manifest_bytes)
        .map_err(|error| format!("Career save manifest is invalid: {error}"))?;
    if manifest.career_id != career_id
        || manifest.save_revision != save_revision
        || manifest.format_version != 1
    {
        return Err("Career save manifest does not match the requested revision.".to_owned());
    }
    Ok(())
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct SaveManifest {
    format_version: u32,
    career_id: String,
    save_revision: u64,
}

fn validate_run_id(run_id: &str) -> Result<(), String> {
    if run_id.is_empty()
        || run_id.len() > 64
        || !run_id
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-' || byte == b'_')
    {
        return Err("Checkpoint run ID contains invalid characters.".to_owned());
    }
    Ok(())
}

fn check_cancelled(cancelled: &AtomicBool) -> Result<(), String> {
    if cancelled.load(Ordering::Relaxed) {
        Err(SkipError::Cancelled.to_string())
    } else {
        Ok(())
    }
}

fn sync_directory(path: &Path) -> Result<(), String> {
    #[cfg(unix)]
    {
        fs::File::open(path)
            .and_then(|directory| directory.sync_all())
            .map_err(|error| format!("Could not sync checkpoint directory: {error}"))?;
    }
    #[cfg(not(unix))]
    let _ = path;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{run_skip, EuropeanCompetition, EuropeanRoster, FixtureInput, SCHEMA_VERSION};
    use std::sync::atomic::AtomicBool;

    fn fixture_request() -> SeasonRequest {
        SeasonRequest {
            schema_version: SCHEMA_VERSION,
            career_id: "3d07c56c80221ec18226406137ab7dbe".to_owned(),
            save_revision: 8,
            season_year: 2026,
            seed: 77,
            fixtures: vec![FixtureInput {
                id: "fixture-1".to_owned(),
                date: "2026-08-01".to_owned(),
                competition: "league".to_owned(),
                home: "Home".to_owned(),
                away: "Away".to_owned(),
                is_home: true,
                my_rating: 75.0,
                opponent_rating: 73.0,
                my_rest_days: 4,
                opponent_rest_days: 4,
                requires_winner: false,
                existing_result: None,
            }],
            injury_world_state: None,
            stamina_world_state: None,
            european_qualification: None,
            european_rosters: [
                EuropeanCompetition::Ucl,
                EuropeanCompetition::Uel,
                EuropeanCompetition::Uecl,
            ]
            .into_iter()
            .map(|competition| EuropeanRoster {
                competition,
                scheduled: false,
                participants: Vec::new(),
            })
            .collect(),
            cup_draws: Vec::new(),
        }
    }

    #[test]
    fn checkpoint_is_written_only_after_complete_plan_and_matching_revision() {
        let root = std::env::temp_dir().join(format!(
            "matchday-season-engine-test-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let request = fixture_request();
        let plan = run_skip(request.clone(), &AtomicBool::new(false), |_| {}).unwrap();
        let manifest_dir = root.join(&request.career_id);
        fs::create_dir_all(&manifest_dir).unwrap();
        fs::write(
            manifest_dir.join("manifest.json"),
            serde_json::json!({
                "formatVersion": 1,
                "careerId": request.career_id,
                "saveRevision": request.save_revision,
                "updatedAt": "2027-01-02T00:00:00.000Z"
            })
            .to_string(),
        )
        .unwrap();

        let destination = commit_checkpoint(
            &root,
            &request,
            &plan,
            request.save_revision,
            "run-one",
            &AtomicBool::new(false),
        )
        .unwrap();
        assert!(destination.is_file());

        let stale_plan = run_skip(request.clone(), &AtomicBool::new(false), |_| {}).unwrap();
        assert!(commit_checkpoint(
            &root,
            &request,
            &stale_plan,
            request.save_revision + 1,
            "run-two",
            &AtomicBool::new(false),
        )
        .is_err());
        assert!(!destination.with_file_name("run-two.json").exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn cancellation_leaves_no_checkpoint_or_temporary_file() {
        let root = std::env::temp_dir().join(format!(
            "matchday-season-engine-cancel-test-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let request = fixture_request();
        let manifest_dir = root.join(&request.career_id);
        fs::create_dir_all(&manifest_dir).unwrap();
        fs::write(
            manifest_dir.join("manifest.json"),
            serde_json::json!({
                "formatVersion": 1,
                "careerId": request.career_id,
                "saveRevision": request.save_revision
            })
            .to_string(),
        )
        .unwrap();
        let plan = run_skip(request.clone(), &AtomicBool::new(false), |_| {}).unwrap();
        let cancelled = AtomicBool::new(true);
        assert!(commit_checkpoint(
            &root,
            &request,
            &plan,
            request.save_revision,
            "cancelled-run",
            &cancelled
        )
        .is_err());
        let checkpoints = manifest_dir.join("engine-checkpoints");
        assert!(!checkpoints.exists());
        fs::remove_dir_all(root).unwrap();
    }

    #[test]
    fn cancellation_during_simulation_rolls_back_before_any_checkpoint_write() {
        let root = std::env::temp_dir().join(format!(
            "matchday-season-engine-mid-cancel-test-{}-{}",
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        let request = fixture_request();
        let save_directory = root.join(&request.career_id);
        fs::create_dir_all(&save_directory).unwrap();
        fs::write(
            save_directory.join("manifest.json"),
            serde_json::json!({
                "formatVersion": 1,
                "careerId": request.career_id,
                "saveRevision": request.save_revision
            })
            .to_string(),
        )
        .unwrap();
        let cancelled = AtomicBool::new(false);
        let result = run_and_commit_skip(
            &root,
            request.clone(),
            request.save_revision,
            "mid-cancel",
            &cancelled,
            |_| cancelled.store(true, Ordering::Relaxed),
        );
        assert!(result.unwrap_err().contains("cancelled"));
        assert!(!save_directory.join("engine-checkpoints").exists());
        fs::remove_dir_all(root).unwrap();
    }
}
