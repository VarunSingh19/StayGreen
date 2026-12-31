//! What the window may ask for. No logic here.

use tauri::{AppHandle, State};

use crate::app::{self, AppState, Snapshot};
use crate::storage::settings::Settings;

#[tauri::command]
pub fn snapshot(app: AppHandle) -> Snapshot {
    app::snapshot(&app)
}

#[tauri::command]
pub fn set_running(state: State<'_, AppState>, running: bool) {
    state.engine.set_running(running);
}

#[tauri::command]
pub fn save_settings(app: AppHandle, settings: Settings) -> Result<(), String> {
    app::save_settings(&app, settings)
}

#[tauri::command]
pub fn set_open_with_windows(app: AppHandle, enabled: bool) -> Result<(), String> {
    app::set_open_with_windows(&app, enabled)
}

#[tauri::command]
pub async fn check_for_update(app: AppHandle) -> Result<bool, String> {
    app::look_for_update(&app).await
}

#[tauri::command]
pub async fn install_update(app: AppHandle) -> Result<(), String> {
    app::install_update(&app).await
}

#[tauri::command]
pub fn quit(app: AppHandle) {
    app.exit(0);
}
