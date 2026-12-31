# StayGreen: design

A small Windows app that keeps Microsoft Teams on Available and the screen on during the hours you choose. It never moves the mouse cursor.

It is free and open source, under the [MIT License](../LICENSE).

## Why

- **Teams shows Away after about five idle minutes,** also when you are reading, on the phone or thinking.
- **Most tools for this move the cursor, or use Presentation Mode,** which mutes Teams notifications.

## Goals

1. Open, press Start, done. Everything used daily is on one small window.
2. It stays out of the way: no cursor movement, no muted notifications, no window needed.
3. One file to download, no admin rights.
4. Light while it runs: no window is kept in memory when it is closed to the tray.

## Not in this version

- **macOS and Linux.** The Windows calls sit behind one trait (`platform/`), so another system is one new file there.
- **Phones.** Teams on a phone shows Away whenever it is in the background, so no app can do this.
- **Hiding.** "Stay green" is about the Teams dot. The app has a tray icon, a normal name in Task Manager and an uninstaller. It doesn't hide from IT, antivirus or monitoring.

## What it can't do

- A locked or sleeping PC still shows Away.
- It can't act on a window that runs as administrator while that window is in front.

## Behaviour

Every 3 seconds, while it is started:

| Situation                                                      | Status                        | What it does                                                    |
| -------------------------------------------------------------- | ----------------------------- | --------------------------------------------------------------- |
| Outside the hours, or on a day off                             | Waiting, with when it resumes | Lets the screen sleep                                           |
| Inside the hours, you used the PC within the idle time         | Standing by                   | Keeps the screen on                                             |
| Inside the hours, idle for the idle time (60 s unless changed) | Active                        | Keeps the screen on, and presses `F15`, a key that does nothing |
| Stopped                                                        | Stopped                       | Nothing; it doesn't even wake up                                |

- **The screen stays on** through `SetThreadExecutionState`, not Presentation Mode, so Teams notifications aren't muted. It can be switched off.
- **Started by hand it waits for Start. Started with Windows it starts by itself.**
- **Pressing Start sends the window to the tray** after a moment, long enough to see that it started.
- **Closing or minimizing the window leaves it in the tray.** Quit is in the tray menu and in the settings.
- **A second launch** shows the window of the first.

### The rules that are easy to get wrong

- **A shift belongs to the day it starts on.** 22:00 to 06:00 on Friday ends on Saturday at 06:00, also when Saturday is off.
- **The same start and end is all day.**
- **The app's own key isn't a person.** Windows counts it as activity, so the engine remembers when it pressed it; the status stays Active until a person really uses the PC.
- **The idle time is 5 to 240 seconds,** because Teams turns Away at about 300.
- **A change applies at once,** also while the app is started.
- **At least one day stays chosen.** All seven is every day.

## The window

```
┌──────────────────────────┐   ┌──────────────────────────┐
│ ● ● ●    StayGreen     ⚙ │   │ ● ● ●    Settings   Done │
│                          │   │ Take over after    1 min │
│        ● Active          │   │ Open with Windows   [◯━] │
│       until 17:00        │   │ Start in the tray   [◯━] │
│        [ Stop ]          │   │ Appearance   Auto  ☀  ☾  │
│                          │   │ Colour       ● ● ● ● ● ● │
│ Hours     09:00 – 17:00  │   │ Version            1.0.0 │
│ Days      S M T W T F S  │   │                          │
│ Keep screen on      [◯━] │   │      Quit StayGreen      │
└──────────────────────────┘   └──────────────────────────┘
```

- **One window, one level.** The settings replace the content; there is no sidebar and no second window.
- **Nothing has a Save button.** Each change is saved as it is made.
- **Mac-like:** traffic-light buttons, grouped rounded rows, switches, a segmented control. Frosted glass behind it on Windows 11 (22H2 and newer), a plain colour before that.
- **Accessible:** everything works from the keyboard, has a name for screen readers, meets 4.5:1 contrast for text, and respects reduced motion.

## Approaches considered

|                      | For                                                                                                                           | Against                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Tauri 2 (chosen)** | Rust does the work; the window is React and Tailwind, which many people know; tray, installer and signed updates are built in | The window uses Windows' WebView2, which takes memory while it is open             |
| Slint                | Pure Rust, less memory                                                                                                        | Every Mac-like control is made by hand, in a language few people know              |
| Python with Tk       | Least code                                                                                                                    | Tk can't look like this, and it ships as a folder of files that must stay together |

The WebView's cost is met by destroying the window when it closes to the tray.

## Structure

```
StayGreen/
  docs/                  this design, the decisions
  src/                   the window: shows and asks, decides nothing
    views/               Home, Settings
    components/          title bar; ui/ has the switch, rows, segments
    features/            pure text helpers, each with a test
    lib/                 the calls to Rust, the shared types
  website/               the product page: a desktop with the same window working on it
  scripts/media/         makes the images and the film from the same window
  src-tauri/src/         everything the app does
    commands.rs          what the window may ask for; no logic
    app.rs               the state the window sees; tells window and tray of changes
    window.rs tray.rs    the window and the tray icon
    services/            engine, schedule, startup, updates
    platform/            the Windows calls, behind the System trait
    storage/             the settings file and its checks
```

- `services/schedule.rs` is pure: given the settings and a time, is it on, until when, and when next.
- `services/engine.rs` runs one thread. It talks to Windows only through `System`, so tests use a pretend PC and clock.
- Settings are in `%APPDATA%\com.staygreen.desktop\settings.json`, written to a temporary file and then swapped in. A broken file gives the defaults.
- Rust sends the window one whole snapshot on every change, so the window can't drift from the truth.

## Release

- One file: `StayGreen-setup.exe`, a per-user installer without admin rights. Its uninstaller also removes the startup entry.
- Updates come from the project's own GitHub releases and are installed only if signed with our key.
- The installer isn't signed with a paid certificate, so Windows SmartScreen warns on first run.

## Done when

- Tests cover the schedule (overnight, days off, all day), the engine (idle, own key press, stop) and the settings checks.
- The installed app was started, stopped, scheduled, closed to the tray, reopened and quit on Windows.
- Windows' own idle time was seen going back to zero without the cursor moving.
