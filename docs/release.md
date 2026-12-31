# Making a release

1. Change `version` in `package.json` and `src-tauri/Cargo.toml` to the new one, and add it to [CHANGELOG.md](../CHANGELOG.md).
2. Run `npm run check` and `npm run check:rust`.
3. Build the signed installer. The key is kept outside the repository, by whoever makes releases:

   ```bash
   export TAURI_SIGNING_PRIVATE_KEY="$HOME/.tauri/staygreen.key"
   export TAURI_SIGNING_PRIVATE_KEY_PASSWORD=""
   npm run release
   ```

4. Install it on a PC and use it.
5. Make a GitHub release with the tag `v<version>` and these two files from `src-tauri/target/release/upload/`. Keep their names, because the Download buttons and installed apps look for them:
   - `StayGreen-setup.exe`, what people download
   - `latest.json`, which tells installed apps about the new version

**Keep a copy of the key somewhere safe.** Installed apps accept only updates signed with it. Without it, everyone has to install the next version by hand. Never commit or share it.
