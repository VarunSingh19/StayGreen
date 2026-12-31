// Puts the two files of a GitHub release in one folder, after the installer is built.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const BUILT = "src-tauri/target/release/bundle/nsis";
const OUT = "src-tauri/target/release/upload";
// Without the version in it, so the website's Download button always gets the newest one.
const INSTALLER = "StayGreen-setup.exe";

const { version } = JSON.parse(readFileSync("package.json", "utf8"));
const built = `${BUILT}/StayGreen_${version}_x64-setup.exe`;
mkdirSync(OUT, { recursive: true });
copyFileSync(built, `${OUT}/${INSTALLER}`);

// What installed apps read to find a newer version.
const signature = readFileSync(`${built}.sig`, "utf8");
const url = `https://github.com/VarunSingh19/StayGreen/releases/download/v${version}/${INSTALLER}`;
const latest = { version, platforms: { "windows-x86_64": { signature, url } } };
writeFileSync(`${OUT}/latest.json`, `${JSON.stringify(latest, null, 2)}\n`);
console.log(`Ready to upload from ${OUT}: ${INSTALLER}, latest.json (${version})`);
