use windows_sys::Win32::System::Power::{
    ES_CONTINUOUS, ES_DISPLAY_REQUIRED, ES_SYSTEM_REQUIRED, SetThreadExecutionState,
};
use windows_sys::Win32::System::SystemInformation::GetTickCount;
use windows_sys::Win32::UI::Input::KeyboardAndMouse::{
    GetLastInputInfo, KEYEVENTF_KEYUP, LASTINPUTINFO, VK_F15, keybd_event,
};

use super::System;

pub struct Windows;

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
