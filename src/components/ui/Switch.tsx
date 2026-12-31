interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** A whole row that works as one switch, so it is easy to hit. */
export function SwitchRow({ label, checked, onChange }: Props) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center justify-between gap-3 px-3">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        aria-checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="switch"
      />
    </label>
  );
}
