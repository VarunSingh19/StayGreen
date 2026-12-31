// Stands in for Rust (src/lib/api.ts) on the website. It pretends that it is always inside the hours.
import type { api as realApi } from "../src/lib/api";
import type { Settings, Snapshot, Status } from "../src/lib/types";

const HIDES_AFTER_MS = 1500;
/** The app waits for a minute without input. A visitor shouldn't have to. */
const IDLE_MS = 2500;

let snapshot: Snapshot = {
  settings: {
    start: "09:00",
    end: "17:00",
    days: [1, 2, 3, 4, 5],
    idleSeconds: 60,
    screenOn: true,
    startInTray: false,
    theme: "auto",
    accent: "green",
  },
  status: { kind: "stopped" },
  openWithWindows: false,
  glass: true,
  version: __APP_VERSION__,
  canUpdate: true,
  update: null,
};
let show: (snapshot: Snapshot) => void = () => {};
let idle = 0;
let hide = 0;

function change(part: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...part };
  show(snapshot);
  document.dispatchEvent(new CustomEvent<Snapshot>("demo", { detail: snapshot }));
}

function until({ start, end }: Settings): string | null {
  if (start === end) return null;
  const at = new Date();
  const [hour, minute] = end.split(":").map(Number);
  at.setHours(hour ?? 0, minute ?? 0, 0, 0);
  return at.toISOString();
}

const on = (kind: "active" | "standingBy"): Status => ({ kind, until: until(snapshot.settings) });

/** The visitor did something: stand by, then take over once they rest. */
function noticed() {
  if (snapshot.status.kind === "stopped") return;
  if (snapshot.status.kind === "active") change({ status: on("standingBy") });
  window.clearTimeout(idle);
  idle = window.setTimeout(() => change({ status: on("active") }), IDLE_MS);
}
for (const type of ["pointermove", "keydown", "wheel", "touchstart"]) {
  window.addEventListener(type, noticed, { passive: true });
}

export const setWindowOpen = (open: boolean) => {
  document.dispatchEvent(new CustomEvent<boolean>("demo-window", { detail: open }));
};

export const api: typeof realApi = {
  snapshot: async () => snapshot,
  setRunning: async (running) => {
    window.clearTimeout(idle);
    window.clearTimeout(hide);
    change({ status: running ? on("standingBy") : { kind: "stopped" } });
    if (running) {
      noticed();
      hide = window.setTimeout(() => setWindowOpen(false), HIDES_AFTER_MS);
    }
  },
  saveSettings: async (settings) => {
    change({ settings });
    if (snapshot.status.kind === "active" || snapshot.status.kind === "standingBy") {
      change({ status: on(snapshot.status.kind) });
    }
  },
  setOpenWithWindows: async (openWithWindows) => change({ openWithWindows }),
  checkForUpdate: async () => false,
  installUpdate: async () => {},
  quit: async () => {
    await api.setRunning(false);
    setWindowOpen(false);
  },
  onSnapshot: async (listener) => {
    show = listener;
    return () => {
      show = () => {};
    };
  },
  close: async () => setWindowOpen(false),
  minimize: async () => setWindowOpen(false),
};
