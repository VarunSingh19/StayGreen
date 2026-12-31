import { describe, expect, it } from "vitest";
import { statusText } from "./statusText";

const thursdayNoon = new Date("2026-01-01T12:00:00");

describe("statusText", () => {
  it("says until when it keeps you available", () => {
    const text = statusText({ kind: "active", until: "2026-01-01T17:00:00" });
    expect(text).toEqual({ title: "Active", detail: "Keeping you available until 17:00" });
  });

  it("says all day when the hours never end", () => {
    expect(statusText({ kind: "standingBy", until: null }).detail).toBe("You're at the PC · on all day");
  });

  it("names the day only when it resumes on another one", () => {
    const at = (resumes: string) => statusText({ kind: "waiting", resumes }, thursdayNoon).detail;
    expect(at("2026-01-01T22:00:00")).toBe("Resumes at 22:00");
    expect(at("2026-01-05T09:00:00")).toBe("Resumes Monday at 09:00");
  });
});
