interface Props<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({ label, value, options, onChange }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-[7px] bg-control p-0.5">
      {options.map((option) => (
        <label
          key={option.value}
          className="cursor-pointer rounded-[5px] px-2.5 py-0.5 has-checked:bg-raised has-checked:shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-accent"
        >
          <input
            type="radio"
            name={label}
            className="sr-only"
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
