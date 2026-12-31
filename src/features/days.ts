export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

/** Turns a day on or off. The last one stays on: without days the app would never run. */
export function toggleDay(days: number[], day: number): number[] {
  if (!days.includes(day)) return [...days, day].sort();
  return days.length === 1 ? days : days.filter((other) => other !== day);
}
