//! Newer versions, from the project's own releases. The updater refuses one without our signature.

use tauri::{AppHandle, Runtime};
use tauri_plugin_updater::{Update, UpdaterExt};

/// Whether tauri.conf.json says where the updates are.
pub fn configured<R: Runtime>(app: &AppHandle<R>) -> bool {
    app.config()
        .plugins
        .0
        .get("updater")
        .and_then(|updater| updater["endpoints"].as_array())
        .is_some_and(|endpoints| !endpoints.is_empty())
}

pub async fn find<R: Runtime>(app: &AppHandle<R>) -> Result<Option<Update>, String> {
    let updater = app.updater().map_err(|error| error.to_string())?;
    updater
        .check()
        .await
        .map_err(|_| "Couldn't check. Are you online?".into())
}

/// Closes the app; the installer opens the new version.
pub async fn install(update: Update) -> Result<(), String> {
    update
        .download_and_install(|_, _| {}, || {})
        .await
        .map_err(|error| format!("The update failed: {error}"))
}
