import { describe, expect, it } from "vitest";
import { rangesOverlap } from "./rangesOverlap";

describe("rangesOverlap", () => {
  it("detects a partial overlap", () => {
    expect(rangesOverlap({ aFrom: 0, aTo: 10, bFrom: 5, bTo: 15 })).toBe(true);
  });

  it("detects one range containing the other", () => {
    expect(rangesOverlap({ aFrom: 0, aTo: 100, bFrom: 20, bTo: 30 })).toBe(true);
  });

  it("rejects disjoint ranges", () => {
    expect(rangesOverlap({ aFrom: 0, aTo: 10, bFrom: 20, bTo: 30 })).toBe(false);
  });

  it("rejects ranges that only touch at an edge", () => {
    expect(rangesOverlap({ aFrom: 0, aTo: 10, bFrom: 10, bTo: 20 })).toBe(false);
  });
});
