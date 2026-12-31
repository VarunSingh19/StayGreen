import type { ReactNode } from "react";
import { api } from "../lib/api";

/** The window's own bar: it can be dragged, and has the Mac's round buttons. */
export function TitleBar({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header data-tauri-drag-region className="grid h-11 shrink-0 grid-cols-[1fr_auto_1fr] items-center px-3">
      <div className="lights flex">
        <button
          type="button"
          aria-label="Close to the tray"
          title="Close to the tray"
          className="light bg-[#ff5f57]"
          onClick={() => void api.close()}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3.5 3.5l5 5m0-5l-5 5" />
          </svg>
        </button>
        <button
          type="button"
          aria-label="Minimize to the tray"
          title="Minimize to the tray"
          className="light bg-[#febc2e]"
          onClick={() => void api.minimize()}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M3 6h6" />
          </svg>
        </button>
        {/* As on a Mac, the third is grey in a window of a fixed size. */}
        <span className="light bg-control" />
      </div>
      <h1 className="pointer-events-none font-semibold">{title}</h1>
      <div className="justify-self-end">{children}</div>
    </header>
  );
}
