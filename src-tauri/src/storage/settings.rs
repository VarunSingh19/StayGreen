//! What the person chose, kept in one small JSON file.

use std::collections::BTreeSet;
use std::path::Path;
use std::{fs, io};

use chrono::NaiveTime;
use serde::{Deserialize, Serialize};

/// Teams turns Away at about 300 idle seconds, so taking over later than this is pointless.
const IDLE_SECONDS: std::ops::RangeInclusive<u32> = 5..=240;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Theme {
    Auto,
    Light,
    Dark,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Accent {
    Green,
    Blue,
    Purple,
    Pink,
    Orange,
    Graphite,
}

#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    #[serde(with = "hh_mm")]
    pub start: NaiveTime,
    #[serde(with = "hh_mm")]
    pub end: NaiveTime,
    /// 0 is Sunday.
    pub days: BTreeSet<u8>,
    pub idle_seconds: u32,
    pub screen_on: bool,
    pub start_in_tray: bool,
    pub theme: Theme,
    pub accent: Accent,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            start: NaiveTime::from_hms_opt(9, 0, 0).expect("a real time"),
            end: NaiveTime::from_hms_opt(17, 0, 0).expect("a real time"),
            days: (0..7).collect(),
            idle_seconds: 60,
            screen_on: true,
            start_in_tray: false,
            theme: Theme::Auto,
            accent: Accent::Green,
        }
    }
}

impl Settings {
    /// Everything from the window or the file passes here before it is used.
    pub fn check(self) -> Result<Self, String> {
        if self.days.is_empty() || self.days.iter().any(|day| *day > 6) {
            return Err("Choose at least one day.".into());
        }
        if !IDLE_SECONDS.contains(&self.idle_seconds) {
            return Err("The idle time must be 5 to 240 seconds.".into());
        }
        Ok(self)
    }

    /// A missing or broken file gives the defaults: the app must always open.
    pub fn load(file: &Path) -> Self {
        fs::read(file)
            .ok()
            .and_then(|json| serde_json::from_slice::<Self>(&json).ok())
            .and_then(|settings| settings.check().ok())
            .unwrap_or_default()
    }

    /// Written beside the file and swapped in, so a crash never leaves half a file.
    pub fn save(&self, file: &Path) -> io::Result<()> {
        if let Some(folder) = file.parent() {
            fs::create_dir_all(folder)?;
        }
        let draft = file.with_extension("tmp");
        fs::write(&draft, serde_json::to_vec_pretty(self)?)?;
        fs::rename(draft, file)
    }
}

mod hh_mm {
    use chrono::NaiveTime;
    use serde::{Deserialize, Deserializer, Serializer, de::Error};

    pub fn serialize<S: Serializer>(time: &NaiveTime, to: S) -> Result<S::Ok, S::Error> {
        to.collect_str(&time.format("%H:%M"))
    }

    pub fn deserialize<'de, D: Deserializer<'de>>(from: D) -> Result<NaiveTime, D::Error> {
        let text = String::deserialize(from)?;
        NaiveTime::parse_from_str(&text, "%H:%M").map_err(D::Error::custom)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn file(name: &str) -> std::path::PathBuf {
        let folder = format!("staygreen-{}-{name}", std::process::id());
        std::env::temp_dir().join(folder).join("settings.json")
    }

    #[test]
    fn keeps_what_was_saved() {
        let file = file("saved");
        let settings = Settings {
            days: [1, 2].into(),
            accent: Accent::Pink,
            ..Settings::default()
        };
        settings.save(&file).unwrap();
        settings.save(&file).unwrap(); // over an existing file too
        assert_eq!(Settings::load(&file), settings);
        fs::remove_dir_all(file.parent().unwrap()).unwrap();
    }

    #[test]
    fn a_missing_broken_or_refused_file_gives_the_defaults() {
        let file = file("broken");
        assert_eq!(Settings::load(&file), Settings::default());
        fs::create_dir_all(file.parent().unwrap()).unwrap();
        for text in ["{", r#"{"start":"25:00"}"#, r#"{"days":[]}"#] {
            fs::write(&file, text).unwrap();
            assert_eq!(Settings::load(&file), Settings::default(), "{text}");
        }
        fs::remove_dir_all(file.parent().unwrap()).unwrap();
    }

    #[test]
    fn a_setting_the_file_lacks_gets_its_default() {
        let settings: Settings = serde_json::from_str(r#"{"end":"18:30"}"#).unwrap();
        assert_eq!(settings.end, NaiveTime::from_hms_opt(18, 30, 0).unwrap());
        assert_eq!(settings.idle_seconds, 60);
    }

    #[test]
    fn refuses_no_days_unknown_days_and_a_useless_idle_time() {
        let with = |days: &[u8], idle_seconds| {
            Settings {
                days: days.iter().copied().collect(),
                idle_seconds,
                ..Settings::default()
            }
            .check()
            .is_ok()
        };
        assert!(with(&[0], 5) && with(&[6], 240));
        assert!(!with(&[], 60) && !with(&[7], 60) && !with(&[1], 4) && !with(&[1], 241));
    }
}
