import { describe, expect, it } from "vitest";
import { DAY, HOUR } from "../../../constants/time";
import { floorToUnit } from "./floorToUnit";

describe("floorToUnit", () => {
  it("keeps a value already on the boundary", () => {
    expect(floorToUnit(3 * DAY, DAY)).toBe(3 * DAY);
    expect(floorToUnit(0, DAY)).toBe(0);
  });

  it("rounds down to the previous boundary", () => {
    expect(floorToUnit(3 * DAY + HOUR, DAY)).toBe(3 * DAY);
    expect(floorToUnit(4 * DAY - 1, DAY)).toBe(3 * DAY);
  });
});
