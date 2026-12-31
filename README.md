![StayGreen: keeps you available in Teams, without moving the mouse](website/public/media/hero.png)

# StayGreen

Keeps Microsoft Teams on **Available** and your screen on during the hours you choose, without ever moving the mouse.

**[Download for Windows](../../releases/latest/download/StayGreen-setup.exe)** · Windows 10 and 11 · Free and open source

## How to use it

[![Choose your hours, press Start, and step away](website/public/media/how-to.webp)](website/public/media/how-to.mp4)

1. **Choose your hours** and the days you work. Every change saves by itself.
2. **Press Start.** The window moves out of your way, beside the clock.
3. **Step away.** You stay Available, and the mouse never moves.

Click the icon beside the clock to open it again, or right-click it to stop or quit.

## Install

1. Download [StayGreen-setup.exe](../../releases/latest/download/StayGreen-setup.exe).
2. Run it. It needs no admin rights.
3. Press **Start**.

Windows may say it doesn't know the app, because the installer has no paid certificate. Choose **More info**, then **Run anyway**.

## A look at it

| Light                                                             | Dark                                                            |
| ----------------------------------------------------------------- | --------------------------------------------------------------- |
| ![The main window in light](website/public/media/home-light.png)  | ![The main window in dark](website/public/media/home-dark.png)  |
| ![The settings in light](website/public/media/settings-light.png) | ![The settings in dark](website/public/media/settings-dark.png) |

On Windows 11 the window is frosted glass, so what is behind it shows through.

## What it does

- **Stays out of your way.** While you use the PC, it does nothing. After a minute without input it presses `F15`, a key that does nothing, so Teams still counts you as active.
- **Keeps your hours.** Choose a start, an end and the days. It resumes by itself, also for night shifts.
- **Keeps the screen on,** without muting Teams notifications. You can switch this off.
- **Lives in the tray.** Press Start and the window goes there by itself. Click the icon to open it again, right-click to start, stop or quit.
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

## The website

`website/` is the product page: a desktop with the app's own window working on it. Import this repository in [Vercel](https://vercel.com/new) and deploy: `vercel.json` has every setting.

```bash
npm run site       # work on it, with reload
npm run media      # remake the images and the film from the app's screens (needs Edge and ffmpeg)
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

StayGreen is not made or endorsed by Microsoft. Microsoft Teams and Windows are its trademarks.
