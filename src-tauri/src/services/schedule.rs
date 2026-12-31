//! When the app is on. Pure: settings and a local time in, an answer out.

use chrono::{Datelike, Days, NaiveDate, NaiveDateTime};

use crate::storage::settings::Settings;

#[derive(Debug, PartialEq, Eq)]
pub enum Now {
    /// On. `until` is `None` when the hours are the whole day.
    On {
        until: Option<NaiveDateTime>,
    },
    Off {
        resumes: NaiveDateTime,
    },
}

/// A shift belongs to the day it starts on, so Friday's 22:00 to 06:00 ends on Saturday morning
/// even when Saturday is off.
pub fn at(settings: &Settings, now: NaiveDateTime) -> Now {
    let today = now.date();
    for day in [today - Days::new(1), today] {
        if let Some((start, end)) = shift(settings, day)
            && start <= now
            && now < end
        {
            let all_day = settings.start == settings.end;
            return Now::On {
                until: (!all_day).then_some(end),
            };
        }
    }
    let resumes = (0..=7)
        .filter_map(|days| shift(settings, today + Days::new(days)))
        .map(|(start, _)| start)
        .find(|start| *start > now)
        .expect("Settings::check leaves at least one day");
    Now::Off { resumes }
}

fn shift(settings: &Settings, day: NaiveDate) -> Option<(NaiveDateTime, NaiveDateTime)> {
    let weekday = day.weekday().num_days_from_sunday() as u8;
    let last_day = if settings.end > settings.start {
        day
    } else {
        day + Days::new(1)
    };
    settings.days.contains(&weekday).then(|| {
        (
            day.and_time(settings.start),
            last_day.and_time(settings.end),
        )
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::NaiveTime;

    /// 4 January 2026 is a Sunday, so the day of the month minus 4 is the weekday.
    fn on(day: u32, time: &str) -> NaiveDateTime {
        NaiveDate::from_ymd_opt(2026, 1, day)
            .unwrap()
            .and_time(clock(time))
    }

    fn clock(time: &str) -> NaiveTime {
        NaiveTime::parse_from_str(time, "%H:%M").unwrap()
    }

    fn hours(start: &str, end: &str, days: &[u8]) -> Settings {
        Settings {
            start: clock(start),
            end: clock(end),
            days: days.iter().copied().collect(),
            ..Settings::default()
        }
    }

    fn until(end: NaiveDateTime) -> Now {
        Now::On { until: Some(end) }
    }

    const WEEKDAYS: &[u8] = &[1, 2, 3, 4, 5];

    #[test]
    fn a_day_shift_includes_its_start_and_not_its_end() {
        let settings = hours("09:00", "17:00", WEEKDAYS);
        let resumes = |at| Now::Off { resumes: at };
        assert_eq!(at(&settings, on(5, "08:59")), resumes(on(5, "09:00")));
        assert_eq!(at(&settings, on(5, "09:00")), until(on(5, "17:00")));
        assert_eq!(at(&settings, on(5, "16:59")), until(on(5, "17:00")));
        assert_eq!(at(&settings, on(5, "17:00")), resumes(on(6, "09:00")));
    }

    #[test]
    fn days_off_are_skipped() {
        let settings = hours("09:00", "17:00", WEEKDAYS);
        let monday = Now::Off {
            resumes: on(12, "09:00"),
        };
        assert_eq!(at(&settings, on(9, "18:00")), monday);
        assert_eq!(at(&settings, on(10, "12:00")), monday);
    }

    #[test]
    fn an_overnight_shift_ends_on_a_day_off() {
        let settings = hours("22:00", "06:00", WEEKDAYS);
        assert_eq!(at(&settings, on(9, "23:00")), until(on(10, "06:00")));
        assert_eq!(at(&settings, on(10, "05:59")), until(on(10, "06:00")));
        assert_eq!(
            at(&settings, on(10, "06:00")),
            Now::Off {
                resumes: on(12, "22:00")
            }
        );
    }

    #[test]
    fn the_night_before_the_first_work_day_is_off() {
        let settings = hours("22:00", "06:00", WEEKDAYS);
        assert_eq!(
            at(&settings, on(5, "02:00")),
            Now::Off {
                resumes: on(5, "22:00")
            }
        );
    }

    #[test]
    fn one_day_a_week_comes_back_a_week_later() {
        let settings = hours("09:00", "17:00", &[1]);
        assert_eq!(
            at(&settings, on(5, "17:00")),
            Now::Off {
                resumes: on(12, "09:00")
            }
        );
    }

    #[test]
    fn the_same_start_and_end_is_all_day() {
        let settings = hours("09:00", "09:00", &[0, 1, 2, 3, 4, 5, 6]);
        for time in ["00:00", "08:59", "09:00", "23:59"] {
            assert_eq!(
                at(&settings, on(7, time)),
                Now::On { until: None },
                "{time}"
            );
        }
    }
}
