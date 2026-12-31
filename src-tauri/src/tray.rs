//! The tray icon: green while started, grey while stopped.

use tauri::image::Image;
use tauri::menu::{CheckMenuItem, Menu, MenuItem, PredefinedMenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Manager, Wry, include_image};

use crate::app::{self, AppState};
use crate::services::startup;
use crate::window;

const ON: Image<'_> = include_image!("icons/tray-on.png");
const OFF: Image<'_> = include_image!("icons/tray-off.png");

struct Tray {
    icon: tauri::tray::TrayIcon,
    run: MenuItem<Wry>,
    startup: CheckMenuItem<Wry>,
}

pub fn create(app: &AppHandle) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open StayGreen", true, None::<&str>)?;
    let run = MenuItem::with_id(app, "run", "Start", true, None::<&str>)?;
    let startup = CheckMenuItem::with_id(
        app,
        "startup",
        "Open with Windows",
        true,
        startup::is_enabled(),
        None::<&str>,
    )?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let line = PredefinedMenuItem::separator(app)?;
    let menu = Menu::with_items(app, &[&open, &run, &startup, &line, &quit])?;

    let icon = TrayIconBuilder::new()
        .icon(OFF)
        .tooltip("StayGreen: stopped")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, event| choose(app, event.id().as_ref()))
        .on_tray_icon_event(|icon, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                window::show(icon.app_handle());
            }
        })
        .build(app)?;
    app.manage(Tray { icon, run, startup });
    Ok(())
}

fn choose(app: &AppHandle, item: &str) {
    match item {
        "open" => window::show(app),
        "run" => {
            let engine = &app.state::<AppState>().engine;
            engine.set_running(!engine.is_running());
        }
        "startup" => {
            // A failure shows as the tick going back.
            let _ = app::set_open_with_windows(app, !startup::is_enabled());
        }
        "quit" => app.exit(0),
        _ => {}
    }
}

pub fn show(app: &AppHandle, started: bool, opens_with_windows: bool) {
    let Some(tray) = app.try_state::<Tray>() else {
        return;
    };
    let (icon, tooltip, run) = if started {
        (ON, "StayGreen: on", "Stop")
    } else {
        (OFF, "StayGreen: stopped", "Start")
    };
    let _ = tray.icon.set_icon(Some(icon));
    let _ = tray.icon.set_tooltip(Some(tooltip));
    let _ = tray.run.set_text(run);
    let _ = tray.startup.set_checked(opens_with_windows);
}
