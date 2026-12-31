# Security

## Report a problem

**Don't open a public issue for a security problem.** On this repository's page, open **Security**, then **Report a vulnerability**. Only the maintainers see it.

Say which version you use, how to repeat the problem, and what someone could do with it.

We answer as soon as we can, tell you when it is fixed, and ask that you give us time to fix it before telling others.

## Supported versions

Only the latest release gets fixes.

## How StayGreen is protected

- It runs without admin rights, and asks for none.
- It never reads which keys you press. It only asks Windows when the last input was.
- It sends nothing about you anywhere. It only asks this project's releases for a newer version.
- An update is installed only when it is signed with the project's key.
- The window can call only the few commands in `src-tauri/src/commands.rs`, and loads nothing from the internet.
- Everything it is given, from the window or the settings file, is checked before use.
