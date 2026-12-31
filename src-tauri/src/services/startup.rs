//! "Open with Windows": one entry in the person's own Run list, no admin rights.

use std::io;

use winreg::RegKey;
use winreg::enums::{HKEY_CURRENT_USER, KEY_READ, KEY_WRITE};

const NAME: &str = "StayGreen";
const RUN: &str = r"Software\Microsoft\Windows\CurrentVersion\Run";
/// Where Task Manager notes that a person switched an entry off.
const APPROVED: &str = r"Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run";

/// Given to the app when Windows opens it: no window, and started at once.
pub const FLAG: &str = "--minimized";

fn open(path: &str) -> io::Result<RegKey> {
    RegKey::predef(HKEY_CURRENT_USER).open_subkey_with_flags(path, KEY_READ | KEY_WRITE)
}

fn command() -> io::Result<String> {
    Ok(format!("\"{}\" {FLAG}", std::env::current_exe()?.display()))
}

pub fn is_enabled() -> bool {
    let listed = open(RUN).is_ok_and(|run| run.get_value::<String, _>(NAME).is_ok());
    // The first byte is odd when it was switched off in Task Manager.
    let switched_off = open(APPROVED)
        .and_then(|approved| approved.get_raw_value(NAME))
        .is_ok_and(|value| value.bytes.first().is_some_and(|byte| byte % 2 == 1));
    listed && !switched_off
}

pub fn set_enabled(enabled: bool) -> io::Result<()> {
    if enabled {
        if let Ok(approved) = open(APPROVED) {
            ignore_missing(approved.delete_value(NAME))?;
        }
        let (run, _) = RegKey::predef(HKEY_CURRENT_USER).create_subkey(RUN)?;
        run.set_value(NAME, &command()?)
    } else {
        ignore_missing(open(RUN).and_then(|run| run.delete_value(NAME)))
    }
}

/// Corrects the entry when the app was moved.
pub fn repair() {
    let Ok(run) = open(RUN) else { return };
    let (Ok(listed), Ok(expected)) = (run.get_value::<String, _>(NAME), command()) else {
        return;
    };
    if listed != expected {
        let _ = run.set_value(NAME, &expected); // tried again at the next launch
    }
}

fn ignore_missing(result: io::Result<()>) -> io::Result<()> {
    match result {
        Err(error) if error.kind() == io::ErrorKind::NotFound => Ok(()),
        other => other,
    }
}
