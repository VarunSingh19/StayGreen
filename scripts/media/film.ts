// The how-to film as data: what happens, and when, in seconds.
import type { Snapshot } from "../../src/lib/types";

export const LENGTH = 26;

export interface Moment {
  snapshot: Snapshot;
  view: "home" | "settings";
  dark: boolean;
}

const START: Moment = {
  view: "home",
  dark: false,
  snapshot: {
    settings: {
      start: "09:00",
      end: "17:00",
      days: [0, 1, 2, 3, 4, 5, 6],
      idleSeconds: 60,
      screenOn: true,
      startInTray: false,
      theme: "light",
      accent: "green",
    },
    status: { kind: "stopped" },
    openWithWindows: true,
    glass: true,
    version: "1.0.0",
    canUpdate: true,
    update: null,
  },
};
const UNTIL = "2026-01-05T18:00:00";

type Settings = Snapshot["settings"];
const set = (part: Partial<Settings>) => (moment: Moment) => ({
  ...moment,
  snapshot: { ...moment.snapshot, settings: { ...moment.snapshot.settings, ...part } },
});
const status = (next: Snapshot["status"]) => (moment: Moment) => ({
  ...moment,
  snapshot: { ...moment.snapshot, status: next },
});

type Place = readonly [number, number];
/** Where the window stands in the frame, and how much larger than life. */
export const WINDOW = { left: 700, top: 56, scale: 1.4 };
const inWindow = (x: number, y: number): Place => [WINDOW.left + x * WINDOW.scale, WINDOW.top + y * WINDOW.scale];
export const TRAY: Place = [1158, 695];

const AT = {
  end: inWindow(232, 306),
  saturday: inWindow(304, 338),
  sunday: inWindow(129, 338),
  start: inWindow(170, 195),
  settings: inWindow(317, 19),
  dark: inWindow(293, 161),
  blue: inWindow(186, 194),
  green: inWindow(157, 194),
};

export const START_PRESSED = 8.8;

interface Step {
  /** The pointer arrives here and presses. */
  at: number;
  place: Place;
  change: (moment: Moment) => Moment;
}
export const STEPS: Step[] = [
  { at: 4.3, place: AT.end, change: set({ end: "18:00" }) },
  { at: 5.5, place: AT.saturday, change: set({ days: [0, 1, 2, 3, 4, 5] }) },
  { at: 6.5, place: AT.sunday, change: set({ days: [1, 2, 3, 4, 5] }) },
  { at: START_PRESSED, place: AT.start, change: status({ kind: "standingBy", until: UNTIL }) },
  { at: 17.4, place: TRAY, change: (moment) => moment },
  { at: 18.9, place: AT.settings, change: (moment) => ({ ...moment, view: "settings" }) },
  { at: 20, place: AT.dark, change: (moment) => ({ ...set({ theme: "dark" })(moment), dark: true }) },
  { at: 21, place: AT.blue, change: set({ accent: "blue" }) },
  { at: 21.8, place: AT.green, change: set({ accent: "green" }) },
];
/** The window goes to the tray by itself, and comes back when its icon is pressed. */
export const HIDES = 10.3;
export const RETURNS = 17.5;
export const ENDS = 23;

export const CAPTIONS = [
  { from: 2.8, to: 7.6, step: "1", title: "Choose your hours", text: "And the days you work. It saves by itself." },
  { from: 7.6, to: 12, step: "2", title: "Press Start", text: "The window moves out of your way, beside the clock." },
  { from: 12, to: 16.4, step: "3", title: "Step away", text: "You stay available, and the mouse never moves." },
  { from: 16.4, to: ENDS, step: "", title: "One click away", text: "Change your hours, the look, or stop." },
];

export function momentAt(t: number): Moment {
  return STEPS.filter(({ at }) => at <= t).reduce((moment, { change }) => change(moment), START);
}

export const ease = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
};

/** The pointer leaves for the next place 0.8 s ahead, and rests in between. */
export function pointerAt(t: number): Place {
  let from: Place = inWindow(240, 440);
  for (const { at, place } of STEPS) {
    if (t < at) {
      const k = ease((t - (at - 0.85)) / 0.75);
      return [from[0] + (place[0] - from[0]) * k, from[1] + (place[1] - from[1]) * k];
    }
    from = place;
  }
  return from;
}
