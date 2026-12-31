# Working on StayGreen

For people and AI agents. Read [docs/design.md](docs/design.md) before changing what the app does.

## Commands

|                      |                                                                    |
| -------------------- | ------------------------------------------------------------------ |
| `npm run app`        | Run the app with reload                                            |
| `npm run check`      | Types, lint and tests of the window                                |
| `npm run check:rust` | Format, Clippy and tests of the Rust side (`src-tauri/`)           |
| `npm run site`       | The website, with reload                                           |
| `npm run media`      | Remake the images and the film after a change to a screen          |
| `npm run package`    | Build the installer                                                |
| `npm run release`    | Build it signed, for a release: [docs/release.md](docs/release.md) |

## Rules

1. **Rust decides, the window shows.** No schedule, idle or settings rule in `src/`.
2. **Imports go one way.** In `src/`: `lib` ← `components/ui` ← `features` ← `components` ← `views` ← `App`. In Rust: `storage`, `platform` ← `services` ← `app` ← `window`, `tray`, `commands`.
3. **Only `platform/` calls Windows for input, idle and power.** Everything else uses the `System` trait.
4. **`commands.rs` has no logic,** and each command returns an error text a person can read.
5. **Everything from the window or the settings file is checked** by `Settings::check` before use.
6. **Never move the cursor, mute notifications, or hide the app** from Task Manager, IT or antivirus.
7. **The website runs the app's own window.** `website/demoApi.ts` answers in place of Rust, so a new call in `src/lib/api.ts` needs an answer there. Its style names must not repeat the app's.
8. **Keep it small.** A new control must be used daily to be on the first screen. A new package needs a line in [docs/decisions.md](docs/decisions.md).
9. **The update signing key never enters git.**
10. **No document says when something was written or decided.** Git has that.

## Before you're done

- `npm run check` and `npm run check:rust` pass.
- A changed rule has a test.
- You ran the app and used what you changed, in light and dark.
