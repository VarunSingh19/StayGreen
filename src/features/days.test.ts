import { expect, it } from "vitest";
import { toggleDay } from "./days";

it("turns a day on, in the week's order", () => expect(toggleDay([1, 5], 3)).toEqual([1, 3, 5]));
it("turns a day off", () => expect(toggleDay([1, 3, 5], 3)).toEqual([1, 5]));
it("keeps the last day on", () => expect(toggleDay([3], 3)).toEqual([3]));
