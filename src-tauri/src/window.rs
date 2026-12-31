//! The one window. Closing destroys it, so the app takes no WebView memory in the tray.

use std::sync::LazyLock;

use tauri::utils::config::WindowEffectsConfig;
use tauri::window::Effect;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindowBuilder};
use winreg::RegKey;
use winreg::enums::HKEY_LOCAL_MACHINE;

use crate::app::AppState;
use crate::storage::settings::Theme;

const LABEL: &str = "main";
const SIZE: (f64, f64) = (340.0, 440.0);

/// Mica came with Windows 11, build 22000. Before it, the page paints its own background.
pub fn has_glass() -> bool {
    static GLASS: LazyLock<bool> = LazyLock::new(|| {
        RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
            .and_then(|version| version.get_value::<String, _>("CurrentBuildNumber"))
            .is_ok_and(|build| build.parse::<u32>().is_ok_and(|build| build >= 22000))
    });
    *GLASS
}

fn native(theme: Theme) -> Option<tauri::Theme> {
    match theme {
        Theme::Auto => None,
        Theme::Light => Some(tauri::Theme::Light),
        Theme::Dark => Some(tauri::Theme::Dark),
    }
}

pub fn set_theme(app: &AppHandle, theme: Theme) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.set_theme(native(theme));
    }
}

/// Brings the window forward, making it first when it was closed.
pub fn show(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
        return;
    }
    // On Windows a window made inside an event handler hangs, so it is made on a thread of its own.
    let app = app.clone();
    std::thread::spawn(move || {
        if let Err(error) = build(&app) {
            eprintln!("The window couldn't open: {error}");
        }
    });
}

fn build(app: &AppHandle) -> tauri::Result<()> {
    let theme = app.state::<AppState>().engine.settings().theme;
    let mut window = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::default())
        .title("StayGreen")
        .inner_size(SIZE.0, SIZE.1)
        .resizable(false)
        .maximizable(false)
        .center()
        .decorations(false)
        .shadow(true)
        .transparent(true)
        .theme(native(theme));
    if has_glass() {
        window = window.effects(WindowEffectsConfig {
            effects: vec![Effect::Mica],
            ..WindowEffectsConfig::default()
        });
    }
    window.build()?.set_focus()
}
