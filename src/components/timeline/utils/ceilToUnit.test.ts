import { describe, expect, it } from "vitest";
import { DAY, HOUR } from "../../../constants/time";
import { ceilToUnit } from "./ceilToUnit";

describe("ceilToUnit", () => {
  it("keeps a value already on the boundary", () => {
    expect(ceilToUnit(3 * DAY, DAY)).toBe(3 * DAY);
    expect(ceilToUnit(0, DAY)).toBe(0);
  });

  it("rounds up to the next boundary", () => {
    expect(ceilToUnit(3 * DAY + HOUR, DAY)).toBe(4 * DAY);
    expect(ceilToUnit(3 * DAY + 1, DAY)).toBe(4 * DAY);
  });
});
