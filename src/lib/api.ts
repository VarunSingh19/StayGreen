import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { Settings, Snapshot } from "./types";

export const api = {
  snapshot: () => invoke<Snapshot>("snapshot"),
  setRunning: (running: boolean) => invoke<void>("set_running", { running }),
  saveSettings: (settings: Settings) => invoke<void>("save_settings", { settings }),
  setOpenWithWindows: (enabled: boolean) => invoke<void>("set_open_with_windows", { enabled }),
  checkForUpdate: () => invoke<boolean>("check_for_update"),
  installUpdate: () => invoke<void>("install_update"),
  quit: () => invoke<void>("quit"),
  onSnapshot: (show: (snapshot: Snapshot) => void) => listen<Snapshot>("snapshot", (event) => show(event.payload)),
  close: () => getCurrentWindow().close(),
  minimize: () => getCurrentWindow().minimize(),
};
