// Writes latest.json beside the installer: what installed apps read to find a newer version.
import { readFileSync, writeFileSync } from "node:fs";

const REPO = "https://github.com/VarunSingh19/StayGreen";
const folder = "src-tauri/target/release/bundle/nsis";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const installer = `StayGreen_${version}_x64-setup.exe`;
const signature = readFileSync(`${folder}/${installer}.sig`, "utf8");
const url = `${REPO}/releases/download/v${version}/${installer}`;

const latest = { version, platforms: { "windows-x86_64": { signature, url } } };
writeFileSync(`${folder}/latest.json`, `${JSON.stringify(latest, null, 2)}\n`);
console.log(`${folder}/latest.json: ${version}`);
