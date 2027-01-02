// app-tauri/src/lib.rs
mod appearance;

use tauri::AppHandle;

#[tauri::command]
fn process_calendar(
    input: matchday_backend::calendar::CalendarRequest,
) -> Result<Vec<matchday_backend::calendar::CalendarFixture>, String> {
    matchday_backend::calendar::process_calendar(input)
}

#[tauri::command]
fn calculate_standings(
    input: matchday_backend::standings::StandingsRequest,
) -> Result<Vec<matchday_backend::standings::StandingRow>, String> {
    matchday_backend::standings::calculate_standings(input)
}

#[tauri::command]
fn get_engine_version() -> &'static str {
    core_domain::engine_version()
}

#[tauri::command]
fn exit_app(app: AppHandle) {
    app.exit(0);
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            process_calendar,
            calculate_standings,
            get_engine_version,
            exit_app,
            appearance::get_manager_appearance
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
