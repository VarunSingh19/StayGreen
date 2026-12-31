#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod app;
mod commands;
mod platform;
mod services;
mod storage;
mod tray;
mod window;

use std::sync::Mutex;

use tauri::{Manager, RunEvent};

use crate::app::AppState;
use crate::platform::windows::Windows;
use crate::services::engine::Engine;
use crate::services::startup;
use crate::storage::settings::Settings;

fn main() {
    let opened_by_windows = std::env::args().any(|arg| arg == startup::FLAG);

    tauri::Builder::default()
        // First, so that a second launch ends here and shows the first one's window.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            window::show(app)
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            commands::snapshot,
            commands::set_running,
            commands::save_settings,
            commands::set_open_with_windows,
            commands::check_for_update,
            commands::install_update,
            commands::quit,
        ])
        .setup(move |tauri_app| {
            let app = tauri_app.handle().clone();
            startup::repair();

            let settings_file = app.path().app_config_dir()?.join("settings.json");
            let settings = Settings::load(&settings_file);
            let in_tray = opened_by_windows || settings.start_in_tray;
            let on_change = {
                let app = app.clone();
                move || app::changed(&app)
            };
            app.manage(AppState {
                engine: Engine::start(Windows, settings, on_change),
                settings_file,
                update: Mutex::new(None),
            });
            tray::create(&app)?;
            if opened_by_windows {
                app.state::<AppState>().engine.set_running(true);
            }
            if !in_tray {
                window::show(&app);
            }
            tauri::async_runtime::spawn(async move {
                // Offline is fine: the settings have a Check button that says what went wrong.
                let _ = app::look_for_update(&app).await;
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("the app couldn't start")
        .run(|_, event| {
            // Closing the last window isn't quitting. Quit gives an exit code.
            if let RunEvent::ExitRequested {
                api, code: None, ..
            } = event
            {
                api.prevent_exit();
            }
        });
}
