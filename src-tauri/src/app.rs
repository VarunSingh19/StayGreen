//! The app's state, and telling the window and the tray when it changes.

use std::path::PathBuf;
use std::sync::Mutex;
use std::thread;
use std::time::Duration;

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_updater::Update;

use crate::platform::windows::has_glass;
use crate::services::engine::{Engine, Status};
use crate::services::{startup, updates};
use crate::storage::settings::Settings;
use crate::{tray, window};

/// Long enough to see that it started.
const SEEN_STARTING: Duration = Duration::from_millis(1500);

pub struct AppState {
    pub engine: Engine,
    pub settings_file: PathBuf,
    pub update: Mutex<Option<Update>>,
}

/// Everything the window shows. Always sent whole. The same shape as `Snapshot` in src/lib/types.ts.
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    settings: Settings,
    status: Status,
    open_with_windows: bool,
    glass: bool,
    version: String,
    can_update: bool,
    update: Option<String>,
}

pub fn snapshot(app: &AppHandle) -> Snapshot {
    let state = app.state::<AppState>();
    let update = state.update.lock().expect("never poisoned");
    Snapshot {
        settings: state.engine.settings(),
        status: state.engine.status(),
        open_with_windows: startup::is_enabled(),
        glass: has_glass(),
        version: app.package_info().version.to_string(),
        can_update: updates::configured(app),
        update: update.as_ref().map(|update| update.version.clone()),
    }
}

pub fn changed(app: &AppHandle) {
    let snapshot = snapshot(app);
    tray::show(
        app,
        snapshot.status != Status::Stopped,
        snapshot.open_with_windows,
    );
    let _ = app.emit("snapshot", snapshot); // no window open is fine
}

/// Start or Stop in the window. Once started, the window isn't needed and goes to the tray.
pub fn set_running(app: &AppHandle, running: bool) {
    app.state::<AppState>().engine.set_running(running);
    if running {
        let app = app.clone();
        thread::spawn(move || {
            thread::sleep(SEEN_STARTING);
            if app.state::<AppState>().engine.is_running() {
                window::close(&app);
            }
        });
    }
}

pub fn save_settings(app: &AppHandle, settings: Settings) -> Result<(), String> {
    let settings = settings.check()?;
    let state = app.state::<AppState>();
    settings
        .save(&state.settings_file)
        .map_err(|error| format!("Couldn't save the settings: {error}"))?;
    window::set_theme(app, settings.theme);
    state.engine.set_settings(settings);
    changed(app);
    Ok(())
}

pub fn set_open_with_windows(app: &AppHandle, enabled: bool) -> Result<(), String> {
    let result = startup::set_enabled(enabled)
        .map_err(|error| format!("Couldn't change what opens with Windows: {error}"));
    changed(app); // also after a failure, so the switch shows what is true
    result
}

pub async fn look_for_update(app: &AppHandle) -> Result<bool, String> {
    if !updates::configured(app) {
        return Ok(false);
    }
    let update = updates::find(app).await?;
    let found = update.is_some();
    *app.state::<AppState>()
        .update
        .lock()
        .expect("never poisoned") = update;
    changed(app);
    Ok(found)
}

pub async fn install_update(app: &AppHandle) -> Result<(), String> {
    let update = app
        .state::<AppState>()
        .update
        .lock()
        .expect("never poisoned")
        .clone();
    match update {
        Some(update) => updates::install(update).await,
        None => Err("There is no update to install.".into()),
    }
}
