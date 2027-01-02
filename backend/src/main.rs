use matchday_backend::{handle_request, BackendRequest, BackendResponse};
use season_engine::{run_skip, Progress, SeasonRequest, SkipError};
use serde::Serialize;
use serde_json::{json, Value};
use std::collections::HashMap;
use std::io::{self, BufRead, BufWriter, Write};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::thread::{self, JoinHandle};

type SharedWriter = Arc<Mutex<BufWriter<io::Stdout>>>;
type ActiveJobs = Arc<Mutex<HashMap<u64, Arc<AtomicBool>>>>;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ProgressEvent {
    event_type: &'static str,
    request_id: u64,
    progress: Progress,
}

fn main() -> io::Result<()> {
    let stdin = io::stdin();
    let writer = Arc::new(Mutex::new(BufWriter::new(io::stdout())));
    let active_jobs: ActiveJobs = Arc::new(Mutex::new(HashMap::new()));
    let mut workers = Vec::<JoinHandle<()>>::new();

    for line in stdin.lock().lines() {
        let line = line?;
        if line.trim().is_empty() {
            continue;
        }
        reap_finished_workers(&mut workers);

        let request = match serde_json::from_str::<BackendRequest>(&line) {
            Ok(request) => request,
            Err(error) => {
                eprintln!("Invalid backend request: {error}");
                continue;
            }
        };
        match request.method.as_str() {
            "season.skip" => {
                let request_id = request.request_id;
                if let Err(error) = start_skip_request(request, &writer, &active_jobs, &mut workers)
                {
                    eprintln!("Could not start season simulation: {error}");
                    let response = BackendResponse {
                        request_id,
                        result: None,
                        error: Some(error),
                    };
                    if let Err(write_error) = write_line(&writer, &response) {
                        eprintln!("Could not write season start error: {write_error}");
                    }
                }
            }
            "season.cancel" => handle_cancel_request(request, &writer, &active_jobs),
            _ => {
                let response = handle_request(request);
                if let Err(error) = write_line(&writer, &response) {
                    eprintln!("Could not write backend response: {error}");
                }
            }
        }
    }

    if let Ok(jobs) = active_jobs.lock() {
        for cancellation in jobs.values() {
            cancellation.store(true, Ordering::Relaxed);
        }
    }
    for worker in workers {
        if worker.join().is_err() {
            eprintln!("A Rust backend worker panicked.");
        }
    }
    Ok(())
}

fn start_skip_request(
    request: BackendRequest,
    writer: &SharedWriter,
    active_jobs: &ActiveJobs,
    workers: &mut Vec<JoinHandle<()>>,
) -> Result<(), String> {
    let season_request = serde_json::from_value::<SeasonRequest>(request.payload)
        .map_err(|error| format!("Invalid season simulation request: {error}"))?;
    let cancellation = Arc::new(AtomicBool::new(false));
    {
        let mut jobs = active_jobs
            .lock()
            .map_err(|_| "Season simulation registry is unavailable.".to_owned())?;
        if jobs.contains_key(&request.request_id) {
            return Err(format!(
                "Backend request ID {} is already active.",
                request.request_id
            ));
        }
        jobs.insert(request.request_id, Arc::clone(&cancellation));
    }

    let request_id = request.request_id;
    let writer = Arc::clone(writer);
    let active_jobs = Arc::clone(active_jobs);
    workers.push(thread::spawn(move || {
        let result = run_skip(season_request, &cancellation, |progress| {
            let event = ProgressEvent {
                event_type: "progress",
                request_id,
                progress,
            };
            if let Err(error) = write_line(&writer, &event) {
                eprintln!("Could not write season progress: {error}");
                cancellation.store(true, Ordering::Relaxed);
            }
        });
        let response = match result {
            Ok(plan) => match serde_json::to_value(plan) {
                Ok(result) => BackendResponse {
                    request_id,
                    result: Some(result),
                    error: None,
                },
                Err(error) => BackendResponse {
                    request_id,
                    result: None,
                    error: Some(format!(
                        "Could not encode season simulation result: {error}"
                    )),
                },
            },
            Err(SkipError::Cancelled) => BackendResponse {
                request_id,
                result: None,
                error: Some(SkipError::Cancelled.to_string()),
            },
            Err(error) => BackendResponse {
                request_id,
                result: None,
                error: Some(error.to_string()),
            },
        };
        if let Err(error) = write_line(&writer, &response) {
            eprintln!("Could not write season simulation result: {error}");
        }
        if let Ok(mut jobs) = active_jobs.lock() {
            jobs.remove(&request_id);
        }
    }));
    Ok(())
}

fn handle_cancel_request(request: BackendRequest, writer: &SharedWriter, active_jobs: &ActiveJobs) {
    let target_request_id = request
        .payload
        .get("targetRequestId")
        .and_then(Value::as_u64);
    let response = match target_request_id {
        Some(target_request_id) => match active_jobs.lock() {
            Ok(jobs) => match jobs.get(&target_request_id) {
                Some(cancellation) => {
                    cancellation.store(true, Ordering::Relaxed);
                    BackendResponse {
                        request_id: request.request_id,
                        result: Some(json!({ "cancelRequested": true })),
                        error: None,
                    }
                }
                None => BackendResponse {
                    request_id: request.request_id,
                    result: Some(json!({ "cancelRequested": false })),
                    error: None,
                },
            },
            Err(_) => BackendResponse {
                request_id: request.request_id,
                result: None,
                error: Some("Season simulation registry is unavailable.".to_owned()),
            },
        },
        None => BackendResponse {
            request_id: request.request_id,
            result: None,
            error: Some("Cancel request requires targetRequestId.".to_owned()),
        },
    };
    if let Err(error) = write_line(writer, &response) {
        eprintln!("Could not write season cancellation response: {error}");
    }
}

fn write_line(writer: &SharedWriter, value: &impl Serialize) -> io::Result<()> {
    let mut output = writer
        .lock()
        .map_err(|_| io::Error::other("Backend output lock is unavailable."))?;
    serde_json::to_writer(&mut *output, value)?;
    output.write_all(b"\n")?;
    output.flush()
}

fn reap_finished_workers(workers: &mut Vec<JoinHandle<()>>) {
    let mut running = Vec::with_capacity(workers.len());
    for worker in workers.drain(..) {
        if worker.is_finished() {
            if worker.join().is_err() {
                eprintln!("A Rust backend worker panicked.");
            }
        } else {
            running.push(worker);
        }
    }
    *workers = running;
}
