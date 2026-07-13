import { describe, expect, it } from "vitest";
import { DAY, HOUR } from "../constants/time";
import { pxToTime } from "./pxToTime";

const HOUR_WIDTH = 240;

describe("pxToTime", () => {
  it("maps unitWidth pixels to one timeSize unit (timeSize defaults to an hour)", () => {
    expect(pxToTime({ unitWidth: HOUR_WIDTH, px: HOUR_WIDTH })).toBe(HOUR);
  });

  it("scales fractions of the unit linearly without rounding", () => {
    expect(pxToTime({ unitWidth: HOUR_WIDTH, px: 1 })).toBe(15);
    expect(pxToTime({ unitWidth: HOUR_WIDTH, px: 0.5 })).toBe(7.5);
  });

  it("respects a custom timeSize", () => {
    expect(pxToTime({ unitWidth: 100, px: 50, timeSize: DAY })).toBe(12 * HOUR);
  });
});
