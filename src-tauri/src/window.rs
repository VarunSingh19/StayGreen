//! The one window. Closing destroys it, so the app takes no WebView memory in the tray.

use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Manager, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

use crate::app::AppState;
use crate::platform::windows::{has_glass, set_glass};
use crate::storage::settings::Theme;

const LABEL: &str = "main";
const SIZE: (f64, f64) = (340.0, 400.0);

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
        draw_glass(&window);
    }
}

fn draw_glass(window: &WebviewWindow) {
    if let (true, Ok(handle), Ok(theme)) = (has_glass(), window.hwnd(), window.theme()) {
        set_glass(handle.0, theme == tauri::Theme::Dark);
    }
}

/// Leaves the app in the tray.
pub fn close(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(LABEL) {
        let _ = window.close();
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
    let window = WebviewWindowBuilder::new(app, LABEL, WebviewUrl::default())
        .title("StayGreen")
        .inner_size(SIZE.0, SIZE.1)
        .resizable(false)
        .maximizable(false)
        .center()
        .decorations(false)
        .shadow(true)
        .transparent(has_glass())
        // Without this, the window paints white between the glass and the page.
        .no_redirection_bitmap(has_glass())
        .theme(native(theme))
        // Shown once it is drawn, so a dark window doesn't flash white.
        .visible(false)
        .on_page_load(|window, page| {
            if page.event() == PageLoadEvent::Finished {
                let _ = window.show();
                let _ = window.set_focus();
            }
        })
        .build()?;
    draw_glass(&window);
    let own = window.clone();
    window.on_window_event(move |event| match event {
        // Minimized goes to the tray too, whichever way it was done.
        WindowEvent::Resized(_) if own.is_minimized().unwrap_or(false) => {
            let _ = own.close();
        }
        WindowEvent::ThemeChanged(_) => draw_glass(&own),
        _ => {}
    });
    Ok(())
}
