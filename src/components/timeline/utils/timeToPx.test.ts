import { describe, expect, it } from "vitest";
import { DAY, HOUR, MINUTE } from "../../../constants/time";
import { timeToPx } from "./timeToPx";

const HOUR_WIDTH = 240;

describe("timeToPx", () => {
  it("maps one timeSize unit to unitWidth (timeSize defaults to an hour)", () => {
    expect(timeToPx({ unitWidth: HOUR_WIDTH, time: HOUR })).toBe(HOUR_WIDTH);
  });

  it("scales fractions of the unit linearly", () => {
    expect(timeToPx({ unitWidth: HOUR_WIDTH, time: 30 * MINUTE })).toBe(HOUR_WIDTH / 2);
  });

  it("rounds to whole pixels", () => {
    expect(timeToPx({ unitWidth: HOUR_WIDTH, time: 10 })).toBe(1);
    expect(timeToPx({ unitWidth: HOUR_WIDTH, time: 1 })).toBe(0);
  });

  it("respects a custom timeSize", () => {
    expect(timeToPx({ unitWidth: 100, time: 12 * HOUR, timeSize: DAY })).toBe(50);
  });
});
