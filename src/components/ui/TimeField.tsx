import { useEffect, useRef, useState } from "react";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/** Typing "17" passes through 01:00, so a change waits a moment, or until the field is left. */
const SETTLE_MS = 700;

export function TimeField({ label, value, onChange }: Props) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<number>(undefined);

  useEffect(() => setDraft(value), [value]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function commit(next: string) {
    window.clearTimeout(timer.current);
    if (next !== "" && next !== value) onChange(next);
  }

  return (
    <input
      type="time"
      aria-label={label}
      value={draft}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => commit(next), SETTLE_MS);
      }}
      onBlur={() => {
        commit(draft);
        if (draft === "") setDraft(value);
      }}
      className="rounded-md bg-control px-1.5 py-0.5 tabular-nums"
    />
  );
}
