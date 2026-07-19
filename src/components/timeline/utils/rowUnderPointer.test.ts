import { describe, it, expect } from "vitest";
import { ROW_H } from "../geometry";
import { rowUnderPointer } from "./rowUnderPointer";

const CHART_TOP = 100;
const TRACK_COUNT = 4;

describe("rowUnderPointer", () => {
  it("returns the row whose band contains the pointer", () => {
    expect(rowUnderPointer({ clientY: CHART_TOP + ROW_H * 2.5, chartTopClient: CHART_TOP, trackCount: TRACK_COUNT })).toBe(2);
  });

  it("returns the first row at the chart top edge", () => {
    expect(rowUnderPointer({ clientY: CHART_TOP, chartTopClient: CHART_TOP, trackCount: TRACK_COUNT })).toBe(0);
  });

  it("clamps to the first row above the chart", () => {
    expect(rowUnderPointer({ clientY: CHART_TOP - ROW_H, chartTopClient: CHART_TOP, trackCount: TRACK_COUNT })).toBe(0);
  });

  it("clamps to the last row below the chart", () => {
    expect(rowUnderPointer({ clientY: CHART_TOP + ROW_H * TRACK_COUNT * 2, chartTopClient: CHART_TOP, trackCount: TRACK_COUNT })).toBe(TRACK_COUNT - 1);
  });
});
