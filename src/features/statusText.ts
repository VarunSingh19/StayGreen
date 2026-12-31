import type { Status } from "../lib/types";

const time = (at: Date) => at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

function until(at: string | null): string {
  return at === null ? "all day" : `until ${time(new Date(at))}`;
}

function resumes(at: Date, now: Date): string {
  if (at.toDateString() === now.toDateString()) return `Resumes at ${time(at)}`;
  return `Resumes ${at.toLocaleDateString("en-GB", { weekday: "long" })} at ${time(at)}`;
}

/** The two lines under the dot: what the app is doing, and until when. */
export function statusText(status: Status, now = new Date()): { title: string; detail: string } {
  switch (status.kind) {
    case "active":
      return { title: "Active", detail: `Keeping you available ${until(status.until)}` };
    case "standingBy":
      return { title: "Standing by", detail: `You're at the PC · on ${until(status.until)}` };
    case "waiting":
      return { title: "Waiting", detail: resumes(new Date(status.resumes), now) };
    case "stopped":
      return { title: "Stopped", detail: "Press Start to stay available" };
  }
}
