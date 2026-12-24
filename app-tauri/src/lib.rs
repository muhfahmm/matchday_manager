mod appearance;

use tauri::AppHandle;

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
            get_engine_version,
            exit_app,
            appearance::get_manager_appearance
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
