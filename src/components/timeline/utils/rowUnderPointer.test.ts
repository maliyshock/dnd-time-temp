import { describe, it, expect } from "vitest";
import { ROW_H } from "../geometry";
import { rowUnderPointer } from "./rowUnderPointer";

const CHART_TOP = 100;
const TRACK_COUNT = 4;

describe("rowUnderPointer", () => {
  it("returns the row whose band contains the pointer", () => {
    expect(rowUnderPointer(CHART_TOP + ROW_H * 2.5, CHART_TOP, TRACK_COUNT)).toBe(2);
  });

  it("returns the first row at the chart top edge", () => {
    expect(rowUnderPointer(CHART_TOP, CHART_TOP, TRACK_COUNT)).toBe(0);
  });

  it("clamps to the first row above the chart", () => {
    expect(rowUnderPointer(CHART_TOP - ROW_H, CHART_TOP, TRACK_COUNT)).toBe(0);
  });

  it("clamps to the last row below the chart", () => {
    expect(rowUnderPointer(CHART_TOP + ROW_H * TRACK_COUNT * 2, CHART_TOP, TRACK_COUNT)).toBe(TRACK_COUNT - 1);
  });
});
