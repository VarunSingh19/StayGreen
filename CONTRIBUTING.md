# Contributing to StayGreen

Everyone is welcome to report a bug, propose a change or send one. What you contribute is shared under the [MIT License](LICENSE).

## Before you start

- **Something small** (a bug, a text): send a pull request.
- **Something bigger** (a feature, a new package): open an issue first. StayGreen is small on purpose, and a feature must be worth its place.
- Read [AGENTS.md](AGENTS.md), one page on where code goes and the rules, and [docs/design.md](docs/design.md) if you change what the app does.

## Set up

See [Build it yourself](README.md#build-it-yourself).

## Branches and commits

- Branch from `main`: `feat/<topic>`, `fix/<topic>`, `docs/<topic>` or `chore/<topic>`.
- Use [Conventional Commits](https://www.conventionalcommits.org/): `fix: finish an overnight shift on a day off`.

## Before you open a pull request

```bash
npm run check         # types, lint and tests of the window
npm run check:rust    # format, Clippy and tests of the Rust side
```

Then run the app and use what you changed, in light and dark. Add a line to [CHANGELOG.md](CHANGELOG.md) when people will notice the change.
