import { TitleBar } from "../components/TitleBar";
import { Group, Row } from "../components/ui/Group";
import { SwitchRow } from "../components/ui/Switch";
import { TimeField } from "../components/ui/TimeField";
import { DAYS, toggleDay } from "../features/days";
import { statusText } from "../features/statusText";
import type { Settings, Snapshot } from "../lib/types";

interface Props {
  snapshot: Snapshot;
  onRun: (running: boolean) => void;
  onChange: (change: Partial<Settings>) => void;
  onUpdate: () => void;
  onSettings: () => void;
}

export function HomeView({ snapshot, onRun, onChange, onUpdate, onSettings }: Props) {
  const { settings, status, update } = snapshot;
  const { title, detail } = statusText(status);
  const running = status.kind !== "stopped";

  return (
    <>
      <TitleBar title="StayGreen">
        <button type="button" aria-label="Settings" title="Settings" className="icon-button" onClick={onSettings}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="3.2" />
            <path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1" />
          </svg>
        </button>
      </TitleBar>

      <main className="flex flex-1 flex-col px-4 pb-4">
        <section className="flex flex-1 flex-col items-center justify-center gap-4">
          <div role="status" className="text-center">
            <p className="flex items-center justify-center gap-2 text-[22px] font-semibold">
              <span className="dot" data-status={status.kind} />
              {title}
            </p>
            <p className="mt-0.5 text-dim">{detail}</p>
          </div>
          <button type="button" className={running ? "button" : "button button-main"} onClick={() => onRun(!running)}>
            {running ? "Stop" : "Start"}
          </button>
        </section>

        {update !== null && (
          <button type="button" className="mb-3 rounded-[10px] bg-accent px-3 py-2 text-white" onClick={onUpdate}>
            Update to {update} and restart
          </button>
        )}

        <Group>
          <Row label="Hours">
            <div className="flex items-center gap-1.5">
              <TimeField label="From" value={settings.start} onChange={(start) => onChange({ start })} />
              <span className="text-dim">–</span>
              <TimeField label="To" value={settings.end} onChange={(end) => onChange({ end })} />
            </div>
          </Row>
          <Row label="Days">
            <fieldset aria-label="Days" className="flex gap-1">
              {DAYS.map((name, day) => (
                <label key={name} title={name} className="day">
                  <input
                    type="checkbox"
                    aria-label={name}
                    className="sr-only"
                    checked={settings.days.includes(day)}
                    onChange={() => onChange({ days: toggleDay(settings.days, day) })}
                  />
                  {name[0]}
                </label>
              ))}
            </fieldset>
          </Row>
          <SwitchRow
            label="Keep screen on"
            checked={settings.screenOn}
            onChange={(screenOn) => onChange({ screenOn })}
          />
        </Group>
      </main>
    </>
  );
}
