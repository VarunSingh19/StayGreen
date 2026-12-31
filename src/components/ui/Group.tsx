import type { ReactNode } from "react";

/** Rows in one rounded box, with hairlines between them. */
export function Group({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-line rounded-[10px] border border-line bg-group">{children}</div>;
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 px-3">
      <span>{label}</span>
      {children}
    </div>
  );
}
