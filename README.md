# StayGreen

Keeps Microsoft Teams on **Available** and your screen on during the hours you choose, without ever moving the mouse.

Windows 10 and 11. Free and open source.

## Install

1. Download `StayGreen_<version>_x64-setup.exe` from the latest [release](../../releases/latest).
2. Run it. It needs no admin rights.
3. Press **Start**.

Windows may say it doesn't know the app, because the installer has no paid certificate. Choose **More info**, then **Run anyway**.

## What it does

- **Stays out of your way.** While you use the PC, it does nothing. After a minute without input it presses `F15`, a key that does nothing, so Teams still counts you as active.
- **Keeps your hours.** Choose a start, an end and the days. It resumes by itself, also for night shifts.
- **Keeps the screen on,** without muting Teams notifications. You can switch this off.
- **Lives in the tray.** Close the window and it goes on. Right-click the icon to start, stop or quit.
- **Can open with Windows,** and then starts by itself.

## What it can't do

- A locked or sleeping PC still shows Away.
- Teams on a phone shows Away when it is in the background. No app can change that.
- It doesn't hide itself. If your PC belongs to your employer, check that their rules allow it.

## Privacy

StayGreen collects nothing and has no account. Your settings stay in one file on your PC. The only thing it looks up online is whether there is a newer version.

## Uninstall

Windows **Settings**, **Apps**, **StayGreen**, **Uninstall**. This also removes the "Open with Windows" entry.

## Build it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer, [Rust](https://rustup.rs), and the Microsoft C++ Build Tools.

```bash
npm install
npm run app        # run it, with reload
npm run package    # build the installer
```

## More

|                                    |                                        |
| ---------------------------------- | -------------------------------------- |
| [docs/design.md](docs/design.md)   | What it does, how it is built, and why |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to change it                       |
| [docs/release.md](docs/release.md) | How to make a release                  |
| [SECURITY.md](SECURITY.md)         | How to report a security problem       |
| [SUPPORT.md](SUPPORT.md)           | Where to get help                      |
| [CHANGELOG.md](CHANGELOG.md)       | What changed                           |

## License

[MIT](LICENSE). Use it, change it, share it.
