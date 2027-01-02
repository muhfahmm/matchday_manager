// backend/src/lib.rs
pub mod calendar;
pub mod standings;

use serde::{Deserialize, Serialize};
use serde_json::Value;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackendRequest {
    pub request_id: u64,
    pub method: String,
    pub payload: Value,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackendResponse {
    pub request_id: u64,
    pub result: Option<Value>,
    pub error: Option<String>,
}

pub fn handle_request(request: BackendRequest) -> BackendResponse {
    let result = match request.method.as_str() {
        "calendar.process" => serde_json::from_value::<calendar::CalendarRequest>(request.payload)
            .map_err(|error| error.to_string())
            .and_then(calendar::process_calendar)
            .and_then(|result| serde_json::to_value(result).map_err(|error| error.to_string())),
        "standings.calculate" => {
            serde_json::from_value::<standings::StandingsRequest>(request.payload)
                .map_err(|error| error.to_string())
                .and_then(standings::calculate_standings)
                .and_then(|result| serde_json::to_value(result).map_err(|error| error.to_string()))
        }
        method => Err(format!("Unsupported backend method: {method}")),
    };

    match result {
        Ok(value) => BackendResponse {
            request_id: request.request_id,
            result: Some(value),
            error: None,
        },
        Err(error) => BackendResponse {
            request_id: request.request_id,
            result: None,
            error: Some(error),
        },
    }
}
