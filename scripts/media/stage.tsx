// Draws one frame of the film, or one still, around the app's real screens. render.mjs asks for them.

import type { CSSProperties } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import "../../src/app.css";
import "./stage.css";
import { HomeView } from "../../src/views/HomeView";
import { SettingsView } from "../../src/views/SettingsView";
import icon from "../../src-tauri/icons/app.svg";
import available from "../../website/public/wallpaper/available.jpg";
import away from "../../website/public/wallpaper/away.jpg";
import {
  CAPTIONS,
  ENDS,
  ease,
  HIDES,
  LENGTH,
  type Moment,
  momentAt,
  pointerAt,
  RETURNS,
  START_PRESSED,
  STEPS,
  TRAY,
  WINDOW,
} from "./film";

const nothing = () => {};

function AppWindow({ moment, place = "", style }: { moment: Moment; place?: string; style?: CSSProperties }) {
  return (
    <div className={`app-window ${place}`} data-accent={moment.snapshot.settings.accent} style={style}>
      {moment.view === "home" ? (
        <HomeView
          snapshot={moment.snapshot}
          onRun={nothing}
          onChange={nothing}
          onUpdate={nothing}
          onSettings={nothing}
        />
      ) : (
        <SettingsView
          snapshot={moment.snapshot}
          onChange={nothing}
          onOpenWithWindows={nothing}
          onCheck={async () => ""}
          onQuit={nothing}
          onDone={nothing}
        />
      )}
    </div>
  );
}

/** Amber while Teams would say Away, green once StayGreen is on. */
function Wallpaper({ green = 1 }: { green?: number }) {
  return (
    <div className="wallpaper">
      <img src={away} alt="" decoding="sync" />
      <img src={available} alt="" decoding="sync" style={{ opacity: green }} />
    </div>
  );
}

const fade = (t: number, from: number, to: number) => Math.min(ease((t - from) / 0.45), ease((to - t) / 0.35));

function Brand({ line, shown }: { line: string; shown: number }) {
  return (
    <div className="brand pane" style={{ opacity: shown, translate: `0 ${(1 - shown) * 14}px` }}>
      <img src={icon} alt="" decoding="sync" />
      <h2>StayGreen</h2>
      <p>{line}</p>
    </div>
  );
}

function Film({ t }: { t: number }) {
  const [x, y] = pointerAt(t);
  const arrives = ease((t - 2.4) / 0.8);
  // 0 is in its place, 1 is in the tray.
  const hidden = ease((t - HIDES) / 0.6) - ease((t - RETURNS) / 0.5);
  const ending = ease((t - ENDS) / 0.4);
  const pressed = STEPS.some(({ at }) => Math.abs(t - at) < 0.1);
  const minutes = 10 * 60 + 2 + Math.max(0, Math.min(1, (t - 12.6) / 3.2)) * 95;
  const clock = `${Math.floor(minutes / 60)}:${String(Math.floor(minutes % 60)).padStart(2, "0")}`;
  const stepped = fade(t, 12.3, 16.4);
  const isOn = t > START_PRESSED;

  return (
    <div className="stage">
      <Wallpaper green={ease((t - START_PRESSED) / 1.1)} />
      <Brand line="Stay available, without moving the mouse." shown={Math.min(ease(t / 0.6), ease((2.6 - t) / 0.4))} />
      {CAPTIONS.map(({ from, to, step, title, text }) => {
        const shown = fade(t, from, to);
        return (
          shown > 0 && (
            <div key={title} className="caption pane" style={{ opacity: shown, translate: `0 ${(1 - shown) * 14}px` }}>
              {step !== "" && <span className="step">{step}</span>}
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          )
        );
      })}
      {stepped > 0 && (
        <div className="person pane" style={{ opacity: stepped }}>
          <span className="face">
            <i />
          </span>
          <span>
            <b>You</b>
            <br />
            Available
          </span>
          <time>{clock}</time>
        </div>
      )}
      <div className="taskbar">
        <svg viewBox="0 0 64 64" style={{ scale: 1 + 0.35 * Math.sin(Math.PI * ease((t - HIDES - 0.4) / 0.6)) }}>
          <title>StayGreen</title>
          <circle cx="32" cy="32" r="28" fill={isOn ? "#1f9d45" : "#77777d"} />
          <path d="M20 33l9 9 16-18" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
        </svg>
        <time>{clock}</time>
      </div>
      <AppWindow
        place="placed"
        moment={momentAt(t)}
        style={{
          opacity: Math.min(arrives, 1 - hidden, 1 - ending),
          translate: `${(1 - arrives) * 60 + hidden * (TRAY[0] - WINDOW.left)}px ${hidden * (TRAY[1] - WINDOW.top)}px`,
          scale: String(WINDOW.scale * (1 - 0.95 * hidden)),
        }}
      />
      {t > 3.2 && t < ENDS && (
        <svg
          className="pointer"
          viewBox="0 0 24 24"
          style={{
            left: x,
            top: y,
            opacity: fade(t, 3.2, ENDS),
            scale: pressed ? "0.82" : "1",
          }}
        >
          <title>Pointer</title>
          <path
            d="M3 2l7 19 2.8-7.6L20.500 10.500z"
            fill="#111"
            stroke="#fff"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <Brand line="Free and open source, for Windows 10 and 11." shown={ease((t - ENDS - 0.3) / 0.6)} />
    </div>
  );
}

/** The app in light and dark, beside its name. */
function Hero() {
  return (
    <div className="stage hero">
      <Wallpaper />
      <div className="caption pane">
        <img src={icon} alt="" decoding="sync" />
        <h2>StayGreen</h2>
        <p>Keeps you available in Teams, without moving the mouse.</p>
      </div>
      <AppWindow place="back" moment={active("settings")} />
      <AppWindow place="front" moment={active("home")} />
    </div>
  );
}

// Loaded beforehand, so no frame is drawn without its wallpaper. Not decode(): in a tab behind another it never ends.
await Promise.all(
  [icon, away, available].map(
    (src) =>
      new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = resolve;
        image.onerror = reject;
        image.src = src;
      }),
  ),
);

const root = createRoot(document.getElementById("root") as HTMLElement);

/** What the window says once the person has stepped away. */
const ACTIVE = { kind: "active", until: "2026-01-05T18:00:00" } as const;

const active = (view: Moment["view"]): Moment => {
  const moment = momentAt(13);
  const settings = { ...moment.snapshot.settings, theme: "auto" } as const;
  return { ...moment, snapshot: { ...moment.snapshot, settings, status: ACTIVE }, view };
};

const stage = {
  length: LENGTH,
  isDark: (t: number) => momentAt(t).dark && t < ENDS + 0.3,
  frame(t: number) {
    flushSync(() => root.render(<Film t={t} />));
    // The status dot glows by the film's clock, not the real one.
    for (const animation of document.getAnimations()) {
      if (animation instanceof CSSTransition) {
        animation.finish();
        continue;
      }
      animation.pause();
      animation.currentTime = t * 1000;
    }
  },
  still(view: Moment["view"]) {
    flushSync(() =>
      root.render(
        <div className="still">
          <Wallpaper />
          <AppWindow moment={active(view)} />
        </div>,
      ),
    );
  },
  async hero() {
    flushSync(() => root.render(<Hero />));
    await Promise.all([...document.images].map((image) => image.decode()));
  },
};
export type Stage = typeof stage;
Object.assign(window, { stage });
