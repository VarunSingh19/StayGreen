import { useState } from "react";
import { TitleBar } from "../components/TitleBar";
import { Group, Row } from "../components/ui/Group";
import { Segmented } from "../components/ui/Segmented";
import { SwitchRow } from "../components/ui/Switch";
import type { Accent, Settings, Snapshot, Theme } from "../lib/types";

const IDLE_CHOICES = [
  { seconds: 30, label: "30 seconds" },
  { seconds: 60, label: "1 minute" },
  { seconds: 120, label: "2 minutes" },
  { seconds: 240, label: "4 minutes" },
];
const THEMES: { value: Theme; label: string }[] = [
  { value: "auto", label: "Auto" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
const ACCENTS: Accent[] = ["green", "blue", "purple", "pink", "orange", "graphite"];

interface Props {
  snapshot: Snapshot;
  onChange: (change: Partial<Settings>) => void;
  onOpenWithWindows: (enabled: boolean) => void;
  onCheck: () => Promise<string>;
  onQuit: () => void;
  onDone: () => void;
}

export function SettingsView({ snapshot, onChange, onOpenWithWindows, onCheck, onQuit, onDone }: Props) {
  const { settings } = snapshot;
  const [checked, setChecked] = useState<string | null>(null);

  return (
    <>
      <TitleBar title="Settings">
        <button type="button" className="px-1 font-semibold text-accent-text" onClick={onDone}>
          Done
        </button>
      </TitleBar>

      <main className="flex flex-1 flex-col gap-3 px-4 pb-4">
        <Group>
          <Row label="Take over after">
            <select
              aria-label="Take over after"
              value={settings.idleSeconds}
              onChange={(event) => onChange({ idleSeconds: Number(event.target.value) })}
              className="rounded-md bg-control px-1.5 py-1"
            >
              {IDLE_CHOICES.map(({ seconds, label }) => (
                <option key={seconds} value={seconds}>
                  {label}
                </option>
              ))}
            </select>
          </Row>
          <SwitchRow label="Open with Windows" checked={snapshot.openWithWindows} onChange={onOpenWithWindows} />
          <SwitchRow
            label="Start in the tray"
            checked={settings.startInTray}
            onChange={(startInTray) => onChange({ startInTray })}
          />
        </Group>

        <Group>
          <Row label="Appearance">
            <Segmented
              label="Appearance"
              value={settings.theme}
              options={THEMES}
              onChange={(theme) => onChange({ theme })}
            />
          </Row>
          <Row label="Colour">
            <div role="radiogroup" aria-label="Colour" className="flex gap-1">
              {ACCENTS.map((accent) => (
                <label key={accent} title={accent} className="swatch" data-accent={accent}>
                  <input
                    type="radio"
                    name="accent"
                    aria-label={accent}
                    className="sr-only"
                    checked={settings.accent === accent}
                    onChange={() => onChange({ accent })}
                  />
                </label>
              ))}
            </div>
          </Row>
        </Group>

        <Group>
          <Row label="Version">
            <span className="flex items-center gap-2 text-dim">
              <span role="status">{checked ?? snapshot.version}</span>
              {snapshot.canUpdate && (
                <button type="button" className="text-accent-text" onClick={() => void onCheck().then(setChecked)}>
                  Check
                </button>
              )}
            </span>
          </Row>
        </Group>

        <button type="button" className="button mt-auto self-center" onClick={onQuit}>
          Quit StayGreen
        </button>
      </main>
    </>
  );
}
