use std::sync::LazyLock;

use windows_sys::Win32::Foundation::HWND;
use windows_sys::Win32::Graphics::Dwm::{
    DWMSBT_TRANSIENTWINDOW, DWMWA_SYSTEMBACKDROP_TYPE, DWMWA_USE_IMMERSIVE_DARK_MODE,
    DwmSetWindowAttribute,
};
use windows_sys::Win32::System::Power::{
    ES_CONTINUOUS, ES_DISPLAY_REQUIRED, ES_SYSTEM_REQUIRED, SetThreadExecutionState,
};
use windows_sys::Win32::System::SystemInformation::GetTickCount;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
    GetLastInputInfo, KEYEVENTF_KEYUP, LASTINPUTINFO, VK_F15, keybd_event,
};

use winreg::RegKey;
use winreg::enums::HKEY_LOCAL_MACHINE;

use super::System;

pub struct Windows;

/// Frosted glass behind a window came with Windows 11 22H2, build 22621.
pub fn has_glass() -> bool {
    static GLASS: LazyLock<bool> = LazyLock::new(|| {
        RegKey::predef(HKEY_LOCAL_MACHINE)
            .open_subkey(r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
            .and_then(|version| version.get_value::<String, _>("CurrentBuildNumber"))
            .is_ok_and(|build| build.parse::<u32>().is_ok_and(|build| build >= 22621))
    });
    *GLASS
}

/// The glass has a light and a dark kind of its own, which has to be asked for.
pub fn set_glass(window: HWND, dark: bool) {
    let set = |attribute: i32, value: i32| {
        // SAFETY: both attributes take a 4-byte value, which lives through the call. A window that
        // is gone only gives an error, and then there is nothing to draw.
        unsafe {
            DwmSetWindowAttribute(
                window,
                attribute as u32,
                (&raw const value).cast(),
                size_of::<i32>() as u32,
            )
        };
    };
    set(DWMWA_USE_IMMERSIVE_DARK_MODE, dark.into());
    set(DWMWA_SYSTEMBACKDROP_TYPE, DWMSBT_TRANSIENTWINDOW);
}

impl System for Windows {
    fn clock_ms(&self) -> u32 {
        // SAFETY: takes nothing and can't fail.
        unsafe { GetTickCount() }
    }

    fn last_input_ms(&self) -> u32 {
        let mut info = LASTINPUTINFO {
            cbSize: size_of::<LASTINPUTINFO>() as u32,
            dwTime: 0,
        };
        // SAFETY: `info` is a valid struct with its size set, and lives through the call.
        if unsafe { GetLastInputInfo(&mut info) } == 0 {
            return self.clock_ms(); // unknown counts as "just now", so we do nothing
        }
        info.dwTime
    }

    fn press_key(&mut self) {
        // SAFETY: plain values only.
        unsafe {
            keybd_event(VK_F15 as u8, 0, 0, 0);
            keybd_event(VK_F15 as u8, 0, KEYEVENTF_KEYUP, 0);
        }
    }

    fn hold_screen(&mut self, on: bool) {
        // Not Presentation Mode, so Teams notifications aren't muted.
        let hold = if on {
            ES_SYSTEM_REQUIRED | ES_DISPLAY_REQUIRED
        } else {
            0
        };
        // SAFETY: plain values only.
        unsafe { SetThreadExecutionState(ES_CONTINUOUS | hold) };
    }
}
