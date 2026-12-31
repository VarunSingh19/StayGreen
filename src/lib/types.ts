// The same shapes as Rust's `Snapshot` (src-tauri/src/app.rs) and `Settings` (storage/settings.rs).

export type Theme = "auto" | "light" | "dark";
export type Accent = "green" | "blue" | "purple" | "pink" | "orange" | "graphite";

export interface Settings {
  /** "HH:MM", 24-hour */
  start: string;
  end: string;
  /** 0 is Sunday */
  days: number[];
  idleSeconds: number;
  screenOn: boolean;
  startInTray: boolean;
  theme: Theme;
  accent: Accent;
}

/** Times are local, without a zone: "2030-01-31T17:00:00". */
export type Status =
  | { kind: "stopped" }
  | { kind: "active"; until: string | null }
  | { kind: "standingBy"; until: string | null }
  | { kind: "waiting"; resumes: string };

export interface Snapshot {
  settings: Settings;
  status: Status;
  openWithWindows: boolean;
  /** Whether Windows draws frosted glass behind the window. */
  glass: boolean;
  version: string;
  /** Whether this build knows where its updates are. */
  canUpdate: boolean;
  /** The newer version found, if any. */
  update: string | null;
}
