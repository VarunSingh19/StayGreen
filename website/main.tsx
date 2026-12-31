import { createRoot } from "react-dom/client";
import { App } from "../src/App";
import "../src/app.css";
import { statusText } from "../src/features/statusText";
import type { Snapshot } from "../src/lib/types";
import { setWindowOpen } from "./demoApi";
import "./site.css";

function find(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (element === null) throw new Error(`index.html has no ${selector}`);
  return element;
}

const page = document.documentElement;
const demo = find("#demo");
const tray = find("#tray");
const note = find("#note");
let detail = "";

createRoot(demo).render(<App />);

// The app's look is the whole desktop's, as on a Mac. Started, the wallpaper turns from amber to green.
document.addEventListener("demo", (event) => {
  const { status, settings } = (event as CustomEvent<Snapshot>).detail;
  page.dataset.on = String(status.kind !== "stopped");
  page.style.colorScheme = settings.theme === "auto" ? "" : settings.theme;
  detail = status.kind === "stopped" ? "It's stopped" : `It's ${statusText(status).title.toLowerCase()}`;
});

document.addEventListener("demo-window", (event) => {
  const open = (event as CustomEvent<boolean>).detail;
  const hadFocus = demo.contains(document.activeElement);
  if (!open) {
    const from = demo.getBoundingClientRect();
    const to = tray.getBoundingClientRect();
    demo.style.setProperty("--x", `${to.left + to.width / 2 - (from.left + from.width / 2)}px`);
    demo.style.setProperty("--y", `${to.top + to.height / 2 - (from.top + from.height / 2)}px`);
  }
  demo.inert = !open;
  demo.dataset.open = String(open);
  note.textContent = open ? "" : `StayGreen is up here now. ${detail}. Click the tick to open it.`;
  if (!open && hadFocus) tray.focus({ preventScroll: true });
});
tray.addEventListener("click", () => {
  setWindowOpen(true);
  demo.scrollIntoView({ block: "center" });
});

const clock = find("#clock");
function tick() {
  const now = new Date();
  const day = now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  clock.innerHTML = "";
  const date = document.createElement("span");
  date.textContent = `${day} `;
  clock.append(date, now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
  window.setTimeout(tick, 60_000 - (now.getTime() % 60_000));
}
tick();

// Windows can be moved by their bar, with a mouse.
let front = 1;
for (const win of document.querySelectorAll<HTMLElement>(".win")) {
  let x = 0;
  let y = 0;
  win.addEventListener("pointerdown", (event) => {
    const target = event.target as Element;
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    front += 1;
    win.style.zIndex = String(front);
    if (target.closest("button, a") || !target.closest(".title, [data-tauri-drag-region]")) return;
    event.preventDefault();
    const start = { x: event.clientX - x, y: event.clientY - y };
    const move = (to: PointerEvent) => {
      x = to.clientX - start.x;
      y = to.clientY - start.y;
      win.style.translate = `${x}px ${y}px`;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", () => window.removeEventListener("pointermove", move), { once: true });
  });
}
