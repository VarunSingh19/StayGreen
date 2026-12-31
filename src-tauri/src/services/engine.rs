//! Keeps the person available: one thread that looks every few seconds.

use std::sync::{Arc, Condvar, Mutex, MutexGuard};
use std::thread;
use std::time::Duration;

use chrono::{Local, NaiveDateTime};
use serde::Serialize;

use super::schedule::{self, Now};
use crate::platform::System;
use crate::storage::settings::Settings;

const LOOK_EVERY: Duration = Duration::from_secs(3);
/// Windows notes our key within moments of pressing it; its counter moves in steps of up to 16 ms.
const OWN_KEY_MS: std::ops::RangeInclusive<i32> = -50..=250;

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum Status {
    Stopped,
    Active {
        until: Option<NaiveDateTime>,
    },
    /// A person is using the PC, so there is nothing to do.
    StandingBy {
        until: Option<NaiveDateTime>,
    },
    Waiting {
        resumes: NaiveDateTime,
    },
}

struct Worker<S> {
    system: S,
    holding: bool,
    pressed_at: Option<u32>,
}

impl<S: System> Worker<S> {
    fn new(system: S) -> Self {
        Self {
            system,
            holding: false,
            pressed_at: None,
        }
    }

    fn look(&mut self, running: bool, settings: &Settings, now: NaiveDateTime) -> Status {
        if !running {
            self.hold(false);
            self.pressed_at = None;
            return Status::Stopped;
        }
        match schedule::at(settings, now) {
            Now::Off { resumes } => {
                self.hold(false);
                Status::Waiting { resumes }
            }
            Now::On { until } => {
                self.hold(settings.screen_on);
                let last_input = self.system.last_input_ms();
                if self.idle_ms(last_input) >= settings.idle_seconds * 1000 {
                    self.pressed_at = Some(self.system.clock_ms());
                    self.system.press_key();
                    Status::Active { until }
                } else if self.is_own_key(last_input) {
                    Status::Active { until }
                } else {
                    Status::StandingBy { until }
                }
            }
        }
    }

    fn idle_ms(&self, last_input: u32) -> u32 {
        let idle = self.system.clock_ms().wrapping_sub(last_input);
        // Input between the two readings looks like it is a moment ahead.
        if (idle as i32) < 0 && (idle as i32) > -1000 {
            0
        } else {
            idle
        }
    }

    /// Our key resets the PC's idle time as a person's would. Without this, the status would say
    /// that the person is back after each press.
    fn is_own_key(&self, last_input: u32) -> bool {
        self.pressed_at
            .is_some_and(|at| OWN_KEY_MS.contains(&(last_input.wrapping_sub(at) as i32)))
    }

    fn hold(&mut self, on: bool) {
        if on != self.holding {
            self.system.hold_screen(on);
            self.holding = on;
        }
    }
}

struct Shared {
    running: bool,
    settings: Settings,
    status: Status,
    /// Goes up with each change, so one made while the thread is busy isn't missed.
    changes: u64,
}

#[derive(Clone)]
pub struct Engine {
    shared: Arc<(Mutex<Shared>, Condvar)>,
}

impl Engine {
    /// `on_change` is called from the engine's thread, whenever the status is a new one.
    pub fn start<S: System + Send + 'static>(
        system: S,
        settings: Settings,
        on_change: impl Fn() + Send + 'static,
    ) -> Self {
        let engine = Self {
            shared: Arc::new((
                Mutex::new(Shared {
                    running: false,
                    settings,
                    status: Status::Stopped,
                    changes: 0,
                }),
                Condvar::new(),
            )),
        };
        let own = engine.clone();
        thread::spawn(move || own.work(Worker::new(system), on_change));
        engine
    }

    pub fn status(&self) -> Status {
        self.lock().status.clone()
    }

    pub fn is_running(&self) -> bool {
        self.lock().running
    }

    pub fn settings(&self) -> Settings {
        self.lock().settings.clone()
    }

    pub fn set_running(&self, running: bool) {
        self.change(|shared| shared.running = running);
    }

    pub fn set_settings(&self, settings: Settings) {
        self.change(|shared| shared.settings = settings);
    }

    fn change(&self, make: impl FnOnce(&mut Shared)) {
        let mut shared = self.lock();
        make(&mut shared);
        shared.changes += 1;
        self.shared.1.notify_all();
    }

    fn lock(&self) -> MutexGuard<'_, Shared> {
        self.shared
            .0
            .lock()
            .expect("no thread panics while holding this")
    }

    fn work<S: System>(&self, mut worker: Worker<S>, on_change: impl Fn()) {
        loop {
            let (running, settings, seen) = {
                let shared = self.lock();
                (shared.running, shared.settings.clone(), shared.changes)
            };
            let status = worker.look(running, &settings, Local::now().naive_local());

            let mut shared = self.lock();
            if shared.status != status {
                shared.status = status;
                drop(shared);
                on_change();
                shared = self.lock();
            }
            let unchanged = |shared: &mut Shared| shared.changes == seen;
            let wake = &self.shared.1;
            // Stopped, it sleeps until something changes and uses no processor time at all.
            if running {
                drop(wake.wait_timeout_while(shared, LOOK_EVERY, unchanged));
            } else {
                drop(wake.wait_while(shared, unchanged));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use chrono::NaiveDate;

    /// A pretend PC, whose clock moves only when a test says so.
    #[derive(Default)]
    struct Pc {
        clock: u32,
        last_input: u32,
        presses: u32,
        screen_held: bool,
    }

    impl System for Pc {
        fn clock_ms(&self) -> u32 {
            self.clock
        }
        fn last_input_ms(&self) -> u32 {
            self.last_input
        }
        fn press_key(&mut self) {
            self.presses += 1;
            self.last_input = self.clock.wrapping_add(10);
        }
        fn hold_screen(&mut self, on: bool) {
            self.screen_held = on;
        }
    }

    fn at(hour: u32) -> NaiveDateTime {
        NaiveDate::from_ymd_opt(2026, 1, 5)
            .unwrap()
            .and_hms_opt(hour, 0, 0)
            .unwrap()
    }

    fn worker(clock: u32) -> Worker<Pc> {
        Worker::new(Pc {
            clock,
            last_input: clock,
            ..Pc::default()
        })
    }

    fn look_after(worker: &mut Worker<Pc>, seconds: u32) -> Status {
        worker.system.clock = worker.system.clock.wrapping_add(seconds * 1000);
        worker.look(true, &Settings::default(), at(12))
    }

    fn active() -> Status {
        Status::Active {
            until: Some(at(17)),
        }
    }

    fn standing_by() -> Status {
        Status::StandingBy {
            until: Some(at(17)),
        }
    }

    #[test]
    fn presses_the_key_only_once_the_person_is_idle() {
        let mut worker = worker(1_000_000);
        assert_eq!(look_after(&mut worker, 59), standing_by());
        assert_eq!(worker.system.presses, 0);
        assert_eq!(look_after(&mut worker, 1), active());
        assert_eq!(worker.system.presses, 1);
    }

    #[test]
    fn its_own_key_is_not_a_person() {
        let mut worker = worker(1_000_000);
        look_after(&mut worker, 60);
        assert_eq!(look_after(&mut worker, 3), active());
        assert_eq!(look_after(&mut worker, 58), active());
        assert_eq!(worker.system.presses, 2, "pressed again a minute later");
    }

    #[test]
    fn stands_by_when_the_person_comes_back() {
        let mut worker = worker(1_000_000);
        look_after(&mut worker, 60);
        worker.system.last_input = worker.system.clock + 2000;
        assert_eq!(look_after(&mut worker, 3), standing_by());
    }

    #[test]
    fn works_while_the_pcs_counter_starts_again() {
        let mut worker = worker(u32::MAX - 30_000);
        assert_eq!(look_after(&mut worker, 59), standing_by());
        assert_eq!(look_after(&mut worker, 1), active());
        assert_eq!(look_after(&mut worker, 3), active());
    }

    #[test]
    fn input_a_moment_ahead_of_the_clock_is_not_idle() {
        let mut worker = worker(1_000_000);
        worker.system.last_input += 16;
        assert_eq!(look_after(&mut worker, 0), standing_by());
    }

    #[test]
    fn holds_the_screen_only_inside_the_hours_and_while_started() {
        let settings = Settings::default();
        let mut worker = worker(1_000_000);
        worker.look(true, &settings, at(12));
        assert!(worker.system.screen_held);

        let evening = worker.look(true, &settings, at(18));
        assert!(matches!(evening, Status::Waiting { .. }));
        assert!(!worker.system.screen_held);

        worker.look(true, &settings, at(12));
        assert_eq!(worker.look(false, &settings, at(12)), Status::Stopped);
        assert!(!worker.system.screen_held);

        let off = Settings {
            screen_on: false,
            ..settings
        };
        worker.look(true, &off, at(12));
        assert!(!worker.system.screen_held);
    }

    #[test]
    fn does_nothing_while_stopped_or_waiting() {
        let mut worker = worker(1_000_000);
        worker.system.clock += 600_000;
        worker.look(false, &Settings::default(), at(12));
        worker.look(true, &Settings::default(), at(20));
        assert_eq!(worker.system.presses, 0);
    }

    #[test]
    fn the_thread_reports_each_change_at_once() {
        let (tell, told) = std::sync::mpsc::channel();
        let all_day = Settings {
            end: Settings::default().start,
            ..Settings::default()
        };
        let engine = Engine::start(Pc::default(), all_day, move || tell.send(()).unwrap());
        let soon = Duration::from_secs(1); // well under LOOK_EVERY

        engine.set_running(true);
        told.recv_timeout(soon).expect("told of the start");
        assert_eq!(engine.status(), Status::StandingBy { until: None });

        engine.set_running(false);
        told.recv_timeout(soon).expect("told of the stop");
        assert_eq!(engine.status(), Status::Stopped);
    }
}
