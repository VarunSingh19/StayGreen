import { useEffect, useState } from "react";
import { api } from "./lib/api";
import type { Settings, Snapshot } from "./lib/types";
import { HomeView } from "./views/HomeView";
import { SettingsView } from "./views/SettingsView";

export function App() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [inSettings, setInSettings] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    // Listen first, then ask, so no change falls in between.
    const listening = api.onSnapshot(setSnapshot);
    listening
      .then(api.snapshot)
      .then(setSnapshot)
      .catch((error) => setProblem(String(error)));
    return () => void listening.then((stop) => stop());
  }, []);

  useEffect(() => {
    if (snapshot === null) return;
    document.documentElement.dataset.accent = snapshot.settings.accent;
    document.documentElement.dataset.glass = String(snapshot.glass);
  }, [snapshot]);

  /** Rust answers with a new snapshot; only what went wrong is shown from here. */
  function run(call: Promise<unknown>) {
    setProblem(null);
    call.catch((error) => setProblem(String(error)));
  }

  function change(part: Partial<Settings>) {
    if (snapshot === null) return;
    const settings = { ...snapshot.settings, ...part };
    // Shown at once, so two quick changes build on each other. A refusal brings the saved ones back.
    setSnapshot({ ...snapshot, settings });
    run(
      api.saveSettings(settings).catch(async (error) => {
        setSnapshot(await api.snapshot());
        throw error;
      }),
    );
  }

  async function check(): Promise<string> {
    try {
      return (await api.checkForUpdate()) ? "Update found" : "Up to date";
    } catch (error) {
      return String(error);
    }
  }

  return (
    <div className="relative flex h-full flex-col">
      {snapshot !== null &&
        (inSettings ? (
          <SettingsView
            snapshot={snapshot}
            onChange={change}
            onOpenWithWindows={(enabled) => run(api.setOpenWithWindows(enabled))}
            onCheck={check}
            onQuit={() => run(api.quit())}
            onDone={() => setInSettings(false)}
          />
        ) : (
          <HomeView
            snapshot={snapshot}
            onRun={(running) => run(api.setRunning(running))}
            onChange={change}
            onUpdate={() => run(api.installUpdate())}
            onSettings={() => setInSettings(true)}
          />
        ))}
      {problem !== null && (
        <div
          role="alert"
          className="absolute inset-x-4 bottom-4 flex items-start gap-3 rounded-[10px] bg-[#c4281c] px-3 py-2 text-white shadow-lg"
        >
          <span className="flex-1">{problem}</span>
          <button type="button" className="font-semibold" onClick={() => setProblem(null)}>
            OK
          </button>
        </div>
      )}
    </div>
  );
}
