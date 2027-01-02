use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashSet};
use std::sync::atomic::{AtomicBool, Ordering};

pub const SCHEMA_VERSION: u32 = 1;
const MAX_SAFE_INTEGER: u64 = 9_007_199_254_740_991;
const PROGRESS_BATCH_SIZE: usize = 16;

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SeasonRequest {
    pub schema_version: u32,
    pub career_id: String,
    pub save_revision: u64,
    pub season_year: u16,
    pub seed: u32,
    pub fixtures: Vec<FixtureInput>,
    #[serde(default)]
    pub injury_world_state: Option<InjuryWorldState>,
    #[serde(default)]
    pub stamina_world_state: Option<StaminaWorldState>,
    #[serde(default)]
    pub european_qualification: Option<EuropeanQualificationEntries>,
    #[serde(default)]
    pub european_rosters: Vec<EuropeanRoster>,
    #[serde(default)]
    pub cup_draws: Vec<CupDraw>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FixtureInput {
    pub id: String,
    pub date: String,
    pub competition: String,
    pub home: String,
    pub away: String,
    pub is_home: bool,
    pub my_rating: f64,
    pub opponent_rating: f64,
    #[serde(default = "default_rest_days")]
    pub my_rest_days: u8,
    #[serde(default = "default_rest_days")]
    pub opponent_rest_days: u8,
    #[serde(default)]
    pub requires_winner: bool,
    #[serde(default)]
    pub existing_result: Option<MatchScore>,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct MatchScore {
    pub home_score: u8,
    pub away_score: u8,
    #[serde(default)]
    pub penalties: Option<PenaltyScore>,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct PenaltyScore {
    pub home: u8,
    pub away: u8,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum InjurySeverity {
    Knock,
    Minor,
    Moderate,
    Severe,
    LongTerm,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum InjuryCause {
    Match,
    Training,
    Congestion,
    Fatigue,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InjuryRecord {
    pub injury_id: String,
    pub save_id: String,
    pub player_id: String,
    pub player_name: String,
    pub team_id: String,
    pub match_id: Option<String>,
    pub tick_key: String,
    pub severity: InjurySeverity,
    pub injury_type: String,
    pub starts_at: String,
    pub ends_at: String,
    pub days_remaining: u16,
    pub is_active: bool,
    pub source: InjuryCause,
    pub attribute_penalty: f64,
    pub stamina_penalty: f64,
    pub created_at: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InjuryRecoveryEvent {
    pub player_id: String,
    pub injury_id: String,
    pub recovered_at: String,
    pub message: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InjuryWorldState {
    pub save_id: String,
    pub as_of_date: String,
    pub injuries: Vec<InjuryRecord>,
    pub processed_tick_keys: Vec<String>,
    pub recovery_log: Vec<InjuryRecoveryEvent>,
    pub archived_season_years: Vec<u16>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PlayerStaminaState {
    pub current_stamina: f64,
    pub match_fitness: f64,
    pub fatigue_debt: f64,
    pub last_match_date: Option<String>,
    pub updated_at: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StaminaWorldState {
    pub save_id: String,
    pub as_of_date: String,
    pub players: BTreeMap<String, PlayerStaminaState>,
    pub processed_tick_keys: Vec<String>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum EuropeanCompetitionStage {
    LeaguePhase,
    Playoff,
    Qualifying,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum EuropeanQualificationPath {
    Champions,
    League,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum EuropeanQualificationStatus {
    Direct,
    Qualified,
    Eliminated,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "UPPERCASE")]
pub enum QualificationResult {
    W,
    L,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EuropeanQualificationMatchResult {
    pub round: u8,
    pub match_id: Option<String>,
    pub path: Option<EuropeanQualificationPath>,
    pub from_match_id: Option<String>,
    pub match_index: Option<u16>,
    pub opponent: String,
    pub score: String,
    pub result: QualificationResult,
    pub is_home: Option<bool>,
    pub first_leg_score: Option<String>,
    pub second_leg_score: Option<String>,
    pub penalties: Option<PenaltyScore>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EuropeanQualificationBye {
    pub round: u8,
    pub id: String,
    pub from_match_id: Option<String>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EuropeanQualificationEntry {
    pub country: String,
    pub club: String,
    pub position: u16,
    pub stage: EuropeanCompetitionStage,
    pub qualifying_round: Option<u8>,
    pub qualification_entry_round: Option<u16>,
    pub qualification_path: Option<EuropeanQualificationPath>,
    pub qualification_status: Option<EuropeanQualificationStatus>,
    pub qualification_results: Option<Vec<EuropeanQualificationMatchResult>>,
    pub qualification_byes: Option<Vec<EuropeanQualificationBye>>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EuropeanQualificationEntries {
    pub ucl: Vec<EuropeanQualificationEntry>,
    pub uel: Vec<EuropeanQualificationEntry>,
    pub uecl: Vec<EuropeanQualificationEntry>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EuropeanRoster {
    pub competition: EuropeanCompetition,
    pub scheduled: bool,
    #[serde(default)]
    pub participants: Vec<String>,
}

#[derive(Debug, Clone, Copy, Deserialize, Serialize, PartialEq, Eq, Hash)]
#[serde(rename_all = "camelCase")]
pub enum EuropeanCompetition {
    Ucl,
    Uel,
    Uecl,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CupDraw {
    pub competition_id: String,
    pub round_number: u8,
    pub seed: u32,
    pub teams: Vec<String>,
    #[serde(default)]
    pub bye_teams: Vec<String>,
}

#[derive(Debug, Clone, Deserialize, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct CupPairing {
    pub home: String,
    pub away: String,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FixtureResult {
    pub fixture_id: String,
    pub date: String,
    pub competition: String,
    pub home: String,
    pub away: String,
    #[serde(flatten)]
    pub score: MatchScore,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CupDrawResult {
    pub competition_id: String,
    pub round_number: u8,
    pub pairings: Vec<CupPairing>,
    pub bye_teams: Vec<String>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SeasonSkipPlan {
    pub schema_version: u32,
    pub career_id: String,
    pub save_revision: u64,
    pub season_year: u16,
    pub seed: u32,
    pub fixture_results: Vec<FixtureResult>,
    pub injury_world_state: Option<InjuryWorldState>,
    pub stamina_world_state: Option<StaminaWorldState>,
    pub european_qualification: Option<EuropeanQualificationEntries>,
    pub cup_draws: Vec<CupDrawResult>,
}

#[derive(Debug, Clone, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Progress {
    pub phase: String,
    pub completed: usize,
    pub total: usize,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum SkipError {
    Cancelled,
    Invalid(String),
}

impl std::fmt::Display for SkipError {
    fn fmt(&self, formatter: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Cancelled => formatter.write_str("Season simulation cancelled."),
            Self::Invalid(message) => formatter.write_str(message),
        }
    }
}

impl std::error::Error for SkipError {}

pub fn validate_request(request: &SeasonRequest) -> Result<(), SkipError> {
    if request.schema_version != SCHEMA_VERSION {
        return invalid(format!(
            "Unsupported season request schema version: {}.",
            request.schema_version
        ));
    }
    if request.career_id.len() != 32
        || !request
            .career_id
            .bytes()
            .all(|byte| byte.is_ascii_hexdigit())
    {
        return invalid("Career ID must be a 32-character hexadecimal ID.");
    }
    if request.save_revision > MAX_SAFE_INTEGER {
        return invalid("Career save revision exceeds the safe integer range.");
    }
    if !(1900..=9999).contains(&request.season_year) {
        return invalid("Season year is outside the supported range.");
    }
    if let Some(state) = &request.injury_world_state {
        if !state.save_id.eq_ignore_ascii_case(&request.career_id)
            || validate_date(&state.as_of_date).is_err()
            || state.injuries.iter().any(|injury| {
                !injury.save_id.eq_ignore_ascii_case(&request.career_id)
                    || validate_date(&injury.starts_at).is_err()
                    || validate_date(&injury.ends_at).is_err()
                    || !injury.attribute_penalty.is_finite()
                    || !injury.stamina_penalty.is_finite()
            })
        {
            return invalid("Injury state does not match the career snapshot.");
        }
    }
    if let Some(state) = &request.stamina_world_state {
        if !state.save_id.eq_ignore_ascii_case(&request.career_id)
            || validate_date(&state.as_of_date).is_err()
            || state.players.values().any(|player| {
                !player.current_stamina.is_finite()
                    || !player.match_fitness.is_finite()
                    || !player.fatigue_debt.is_finite()
                    || validate_date(&player.updated_at).is_err()
                    || player
                        .last_match_date
                        .as_deref()
                        .is_some_and(|date| validate_date(date).is_err())
            })
        {
            return invalid("Stamina state does not match the career snapshot.");
        }
    }

    let mut fixture_ids = HashSet::with_capacity(request.fixtures.len());
    for fixture in &request.fixtures {
        if fixture.id.trim().is_empty() || !fixture_ids.insert(fixture.id.as_str()) {
            return invalid(format!(
                "Fixture IDs must be non-empty and unique: {}.",
                fixture.id
            ));
        }
        validate_date(&fixture.date)
            .map_err(|message| SkipError::Invalid(format!("Fixture {}: {message}", fixture.id)))?;
        if fixture.home.trim().is_empty()
            || fixture.away.trim().is_empty()
            || normalize_team(&fixture.home) == normalize_team(&fixture.away)
        {
            return invalid(format!(
                "Fixture {} must have two distinct, non-empty teams.",
                fixture.id
            ));
        }
        if fixture.competition.trim().is_empty()
            || !fixture.my_rating.is_finite()
            || !fixture.opponent_rating.is_finite()
            || !(0.0..=150.0).contains(&fixture.my_rating)
            || !(0.0..=150.0).contains(&fixture.opponent_rating)
        {
            return invalid(format!(
                "Fixture {} has invalid simulation inputs.",
                fixture.id
            ));
        }
    }

    let mut declared_competitions = HashSet::with_capacity(request.european_rosters.len());
    for roster in &request.european_rosters {
        if !declared_competitions.insert(roster.competition) {
            return invalid("European roster contains a duplicate competition.");
        }
        if !roster.scheduled {
            continue;
        }
        let participants: HashSet<_> = roster
            .participants
            .iter()
            .map(|club| normalize_team(club))
            .filter(|club| !club.is_empty())
            .collect();
        if roster.participants.len() != 36 || participants.len() != 36 {
            let competition = match roster.competition {
                EuropeanCompetition::Ucl => "UCL",
                EuropeanCompetition::Uel => "UEL",
                EuropeanCompetition::Uecl => "UECL",
            };
            return invalid(format!(
                "{competition} requires exactly 36 unique league-phase participants; found {}.",
                participants.len()
            ));
        }
    }
    if declared_competitions.len() != 3 {
        return invalid("Season request must declare UCL, UEL, and UECL roster state.");
    }

    for draw in &request.cup_draws {
        if draw.competition_id.trim().is_empty() || draw.round_number == 0 {
            return invalid("Cup draw requires a competition and a positive round.");
        }
        let mut teams = HashSet::new();
        if draw
            .teams
            .iter()
            .any(|team| team.trim().is_empty() || !teams.insert(normalize_team(team)))
        {
            return invalid(format!(
                "{} round {} contains empty or duplicate teams.",
                draw.competition_id, draw.round_number
            ));
        }
        let byes: HashSet<_> = draw
            .bye_teams
            .iter()
            .map(|team| normalize_team(team))
            .collect();
        if byes.iter().any(|team| !teams.contains(team)) {
            return invalid(format!(
                "{} round {} has a bye that is not in the team list.",
                draw.competition_id, draw.round_number
            ));
        }
        if (draw.teams.len() - byes.len()) % 2 != 0 {
            return invalid(format!(
                "{} round {} must identify its odd-team bye explicitly.",
                draw.competition_id, draw.round_number
            ));
        }
    }

    Ok(())
}

pub fn run_skip(
    request: SeasonRequest,
    cancelled: &AtomicBool,
    mut report_progress: impl FnMut(Progress),
) -> Result<SeasonSkipPlan, SkipError> {
    validate_request(&request)?;
    let total = request.fixtures.len() + request.cup_draws.len();
    let mut completed = 0usize;
    let mut fixture_results = Vec::new();
    for fixture in &request.fixtures {
        check_cancelled(cancelled)?;
        if fixture.existing_result.is_none() {
            fixture_results.push(simulate_fixture(
                &request.career_id,
                request.save_revision,
                request.season_year,
                request.seed,
                fixture,
            ));
        }
        completed += 1;
        if should_report_progress(completed, total) {
            report_progress(Progress {
                phase: "Simulating fixtures".to_owned(),
                completed,
                total,
            });
        }
    }

    let mut cup_draws = Vec::with_capacity(request.cup_draws.len());
    for draw in &request.cup_draws {
        check_cancelled(cancelled)?;
        cup_draws.push(draw_cup_round(draw));
        completed += 1;
        if should_report_progress(completed, total) {
            report_progress(Progress {
                phase: "Drawing competitions".to_owned(),
                completed,
                total,
            });
        }
    }

    check_cancelled(cancelled)?;
    Ok(SeasonSkipPlan {
        schema_version: SCHEMA_VERSION,
        career_id: request.career_id,
        save_revision: request.save_revision,
        season_year: request.season_year,
        seed: request.seed,
        fixture_results,
        injury_world_state: request.injury_world_state,
        stamina_world_state: request.stamina_world_state,
        european_qualification: request.european_qualification,
        cup_draws,
    })
}

fn simulate_fixture(
    career_id: &str,
    save_revision: u64,
    season_year: u16,
    season_seed: u32,
    fixture: &FixtureInput,
) -> FixtureResult {
    let save_seed = format!("{career_id}-{save_revision}-{season_year}-{season_seed}");
    let rng_seed = format!("{save_seed}-{}-{}", fixture.id, fixture.date);
    let rating_diff = fixture.my_rating - fixture.opponent_rating;
    let my_home_modifier = if fixture.is_home { 0.22 } else { -0.12 };
    let opponent_home_modifier = if fixture.is_home { -0.12 } else { 0.22 };
    let my_xg =
        (1.25 + rating_diff * 0.045 + my_home_modifier + rest_modifier(fixture.my_rest_days))
            .max(0.35);
    let opponent_xg = (1.25 - rating_diff * 0.045
        + opponent_home_modifier
        + rest_modifier(fixture.opponent_rest_days))
    .max(0.35);
    let score = simulate_score(
        &rng_seed,
        my_xg,
        opponent_xg,
        fixture.is_home,
        fixture.requires_winner,
    );

    FixtureResult {
        fixture_id: fixture.id.clone(),
        date: fixture.date.clone(),
        competition: fixture.competition.clone(),
        home: fixture.home.clone(),
        away: fixture.away.clone(),
        score,
    }
}

pub fn simulate_score(
    seed: &str,
    my_xg: f64,
    opponent_xg: f64,
    is_home: bool,
    requires_winner: bool,
) -> MatchScore {
    let mut random = create_rng(hash_string(seed));
    let my_score = sample_goals(my_xg, &mut random);
    let opponent_score = sample_goals(opponent_xg, &mut random);
    let home_score = if is_home { my_score } else { opponent_score };
    let away_score = if is_home { opponent_score } else { my_score };
    let penalties = if requires_winner && home_score == away_score {
        let (my, opponent) = simulate_penalties(&mut random);
        let (home, away) = if is_home {
            (my, opponent)
        } else {
            (opponent, my)
        };
        Some(PenaltyScore { home, away })
    } else {
        None
    };
    MatchScore {
        home_score,
        away_score,
        penalties,
    }
}

fn draw_cup_round(draw: &CupDraw) -> CupDrawResult {
    let bye_teams: HashSet<_> = draw
        .bye_teams
        .iter()
        .map(|team| normalize_team(team))
        .collect();
    let mut teams: Vec<_> = draw
        .teams
        .iter()
        .filter(|team| !bye_teams.contains(&normalize_team(team)))
        .cloned()
        .collect();
    seeded_shuffle(&mut teams, draw.seed);
    let pairings = teams
        .chunks_exact(2)
        .map(|pair| CupPairing {
            home: pair[0].clone(),
            away: pair[1].clone(),
        })
        .collect();
    CupDrawResult {
        competition_id: draw.competition_id.clone(),
        round_number: draw.round_number,
        pairings,
        bye_teams: draw.bye_teams.clone(),
    }
}

fn seeded_shuffle<T>(items: &mut [T], seed: u32) {
    let mut current_seed = if seed == 0 { 1 } else { seed };
    for index in (1..items.len()).rev() {
        current_seed = current_seed
            .wrapping_mul(1_664_525)
            .wrapping_add(1_013_904_223);
        let swap_index = (current_seed as usize) % (index + 1);
        items.swap(index, swap_index);
    }
}

fn hash_string(value: &str) -> u32 {
    let mut hash = 2_166_136_261u32;
    for code_unit in value.encode_utf16() {
        hash = (hash ^ u32::from(code_unit)).wrapping_mul(16_777_619);
    }
    hash
}

fn create_rng(seed: u32) -> impl FnMut() -> f64 {
    let mut state = if seed == 0 { 1 } else { seed };
    move || {
        state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
        f64::from(state) / 4_294_967_296.0
    }
}

fn sample_goals(lambda: f64, random: &mut impl FnMut() -> f64) -> u8 {
    let threshold = (-lambda).exp();
    let mut count = 0;
    let mut probability = 1.0;
    loop {
        count += 1;
        probability *= random();
        if probability <= threshold || count >= 7 {
            break;
        }
    }
    count - 1
}

fn simulate_penalties(random: &mut impl FnMut() -> f64) -> (u8, u8) {
    let mut my = 0;
    let mut opponent = 0;
    for _ in 0..5 {
        if random() < 0.76 {
            my += 1;
        }
        if random() < 0.76 {
            opponent += 1;
        }
    }
    while my == opponent {
        if random() < 0.74 {
            my += 1;
        }
        if random() < 0.74 {
            opponent += 1;
        }
    }
    (my, opponent)
}

fn rest_modifier(rest_days: u8) -> f64 {
    if rest_days >= 5 {
        0.12
    } else if rest_days <= 2 {
        -0.15
    } else {
        0.0
    }
}

fn validate_date(date: &str) -> Result<(), String> {
    let mut parts = date.split('-');
    let year = parts
        .next()
        .filter(|part| part.len() == 4)
        .and_then(|part| part.parse::<i32>().ok());
    let month = parts
        .next()
        .filter(|part| part.len() == 2)
        .and_then(|part| part.parse::<u32>().ok());
    let day = parts
        .next()
        .filter(|part| part.len() == 2)
        .and_then(|part| part.parse::<u32>().ok());
    if parts.next().is_some() {
        return Err(format!("Invalid date: {date}."));
    }
    let (Some(year), Some(month), Some(day)) = (year, month, day) else {
        return Err(format!("Invalid date: {date}."));
    };
    let days_in_month = match month {
        1 | 3 | 5 | 7 | 8 | 10 | 12 => 31,
        4 | 6 | 9 | 11 => 30,
        2 if year % 4 == 0 && (year % 100 != 0 || year % 400 == 0) => 29,
        2 => 28,
        _ => return Err(format!("Invalid date: {date}.")),
    };
    if day == 0 || day > days_in_month {
        return Err(format!("Invalid date: {date}."));
    }
    Ok(())
}

fn normalize_team(team: &str) -> String {
    team.trim()
        .chars()
        .filter(|character| character.is_ascii_alphanumeric())
        .flat_map(char::to_lowercase)
        .collect()
}

fn check_cancelled(cancelled: &AtomicBool) -> Result<(), SkipError> {
    if cancelled.load(Ordering::Relaxed) {
        Err(SkipError::Cancelled)
    } else {
        Ok(())
    }
}

fn should_report_progress(completed: usize, total: usize) -> bool {
    completed % PROGRESS_BATCH_SIZE == 0 || completed == total
}

fn default_rest_days() -> u8 {
    4
}

fn invalid<T>(message: impl Into<String>) -> Result<T, SkipError> {
    Err(SkipError::Invalid(message.into()))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request() -> SeasonRequest {
        SeasonRequest {
            schema_version: SCHEMA_VERSION,
            career_id: "3d07c56c80221ec18226406137ab7dbe".to_owned(),
            save_revision: 4,
            season_year: 2026,
            seed: 812,
            fixtures: vec![
                FixtureInput {
                    id: "league-fixture-1".to_owned(),
                    date: "2026-08-01".to_owned(),
                    competition: "league".to_owned(),
                    home: "Home FC".to_owned(),
                    away: "Away FC".to_owned(),
                    is_home: true,
                    my_rating: 76.0,
                    opponent_rating: 72.0,
                    my_rest_days: 5,
                    opponent_rest_days: 4,
                    requires_winner: false,
                    existing_result: None,
                },
                FixtureInput {
                    id: "already-played".to_owned(),
                    date: "2026-08-02".to_owned(),
                    competition: "league".to_owned(),
                    home: "Other Home".to_owned(),
                    away: "Other Away".to_owned(),
                    is_home: true,
                    my_rating: 70.0,
                    opponent_rating: 70.0,
                    my_rest_days: 4,
                    opponent_rest_days: 4,
                    requires_winner: false,
                    existing_result: Some(MatchScore {
                        home_score: 1,
                        away_score: 0,
                        penalties: None,
                    }),
                },
            ],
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
    fn simulation_is_deterministic_and_does_not_replace_played_results() {
        let first = run_skip(request(), &AtomicBool::new(false), |_| {}).unwrap();
        let second = run_skip(request(), &AtomicBool::new(false), |_| {}).unwrap();
        assert_eq!(first.fixture_results.len(), 1);
        assert_eq!(first.fixture_results[0].score.home_score, 2);
        assert_eq!(first.fixture_results[0].score.away_score, 3);
        assert_eq!(
            serde_json::to_value(first).unwrap(),
            serde_json::to_value(second).unwrap()
        );
    }

    #[test]
    fn score_core_matches_typescript_knockout_penalty_vector() {
        let seed = "3d07c56c80221ec18226406137ab7dbe-4-2026-812-fixture-0-2026-08-01";
        let score = simulate_score(seed, 1.25, 1.25, true, true);
        assert_eq!(score.home_score, 2);
        assert_eq!(score.away_score, 2);
        assert_eq!(score.penalties, Some(PenaltyScore { home: 4, away: 3 }));

        let away_score = simulate_score(seed, 1.25, 1.25, false, true);
        assert_eq!(away_score.home_score, 2);
        assert_eq!(away_score.away_score, 2);
        assert_eq!(
            away_score.penalties,
            Some(PenaltyScore { home: 3, away: 4 })
        );
    }

    #[test]
    fn rejects_a_scheduled_european_phase_with_zero_participants() {
        let mut input = request();
        input.european_rosters[0].scheduled = true;
        assert!(validate_request(&input)
            .unwrap_err()
            .to_string()
            .contains("found 0"));
    }

    #[test]
    fn rejects_missing_european_roster_declarations() {
        let mut input = request();
        input.european_rosters.pop();
        assert!(validate_request(&input)
            .unwrap_err()
            .to_string()
            .contains("declare UCL, UEL, and UECL"));
    }

    #[test]
    fn rejects_health_state_from_another_career() {
        let mut input = request();
        input.stamina_world_state = Some(StaminaWorldState {
            save_id: "4d07c56c80221ec18226406137ab7dbe".to_owned(),
            as_of_date: "2026-08-01".to_owned(),
            players: BTreeMap::new(),
            processed_tick_keys: Vec::new(),
        });
        assert!(validate_request(&input)
            .unwrap_err()
            .to_string()
            .contains("Stamina state"));
    }

    #[test]
    fn serde_contract_uses_renderer_camel_case_and_competition_tags() {
        let mut input = request();
        input.injury_world_state = Some(InjuryWorldState {
            save_id: input.career_id.clone(),
            as_of_date: "2026-08-01".to_owned(),
            injuries: Vec::new(),
            processed_tick_keys: Vec::new(),
            recovery_log: Vec::new(),
            archived_season_years: vec![2025],
        });
        input.european_qualification = Some(EuropeanQualificationEntries {
            ucl: vec![EuropeanQualificationEntry {
                country: "England".to_owned(),
                club: "Example FC".to_owned(),
                position: 2,
                stage: EuropeanCompetitionStage::LeaguePhase,
                qualifying_round: None,
                qualification_entry_round: Some(1),
                qualification_path: Some(EuropeanQualificationPath::League),
                qualification_status: Some(EuropeanQualificationStatus::Qualified),
                qualification_results: Some(vec![EuropeanQualificationMatchResult {
                    round: 1,
                    match_id: Some("tie-1".to_owned()),
                    path: Some(EuropeanQualificationPath::League),
                    from_match_id: None,
                    match_index: Some(0),
                    opponent: "Opponent FC".to_owned(),
                    score: "2-1".to_owned(),
                    result: QualificationResult::W,
                    is_home: Some(true),
                    first_leg_score: None,
                    second_leg_score: None,
                    penalties: None,
                }]),
                qualification_byes: None,
            }],
            uel: Vec::new(),
            uecl: Vec::new(),
        });
        let value = serde_json::to_value(&input).unwrap();
        assert_eq!(value["careerId"], input.career_id);
        assert_eq!(value["saveRevision"], 4);
        assert_eq!(value["injuryWorldState"]["saveId"], input.career_id);
        assert_eq!(value["europeanRosters"][0]["competition"], "ucl");
        assert_eq!(
            value["europeanQualification"]["ucl"][0]["stage"],
            "league_phase"
        );
        assert_eq!(
            value["europeanQualification"]["ucl"][0]["qualificationResults"][0]["result"],
            "W"
        );
        assert!(serde_json::from_value::<SeasonRequest>(value).is_ok());
    }

    #[test]
    fn rejects_duplicate_and_invalid_fixture_data_before_simulating() {
        let mut input = request();
        input.fixtures[1].id = input.fixtures[0].id.clone();
        assert!(validate_request(&input).is_err());
        input.fixtures[1].id = "already-played".to_owned();
        input.fixtures[0].date = "2026-02-30".to_owned();
        assert!(validate_request(&input).is_err());
    }

    #[test]
    fn cancellation_discards_the_in_memory_plan() {
        let mut input = request();
        let first = input.fixtures[0].clone();
        input.fixtures = (0..20)
            .map(|index| FixtureInput {
                id: format!("fixture-{index}"),
                ..first.clone()
            })
            .collect();
        let cancelled = AtomicBool::new(false);
        let result = run_skip(input, &cancelled, |progress| {
            if progress.completed == PROGRESS_BATCH_SIZE {
                cancelled.store(true, Ordering::Relaxed);
            }
        });
        assert_eq!(result.unwrap_err(), SkipError::Cancelled);
    }

    #[test]
    fn cup_pairings_follow_the_typescript_lcg_shuffle() {
        let draw = CupDraw {
            competition_id: "fa_cup".to_owned(),
            round_number: 1,
            seed: 12345,
            teams: ["A", "B", "C", "D", "E", "F"]
                .into_iter()
                .map(str::to_owned)
                .collect(),
            bye_teams: Vec::new(),
        };
        let output = run_skip(
            SeasonRequest {
                cup_draws: vec![draw],
                ..request()
            },
            &AtomicBool::new(false),
            |_| {},
        )
        .unwrap();
        assert_eq!(output.cup_draws[0].pairings.len(), 3);
        let mut team_names: Vec<_> = output.cup_draws[0]
            .pairings
            .iter()
            .flat_map(|pair| [pair.home.as_str(), pair.away.as_str()])
            .collect();
        team_names.sort_unstable();
        assert_eq!(team_names, vec!["A", "B", "C", "D", "E", "F"]);
        assert_eq!(
            output.cup_draws[0].pairings,
            vec![
                CupPairing {
                    home: "D".to_owned(),
                    away: "A".to_owned()
                },
                CupPairing {
                    home: "B".to_owned(),
                    away: "E".to_owned()
                },
                CupPairing {
                    home: "F".to_owned(),
                    away: "C".to_owned()
                }
            ]
        );
    }
}
