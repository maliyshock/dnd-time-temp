import { describe, it, expect } from "vitest";
import { MINUTE } from "../../../constants/time";
import { snapMin } from "./snapMin";

describe("snapMin", () => {
  it("keeps values already on a minute boundary", () => {
    expect(snapMin(0)).toBe(0);
    expect(snapMin(MINUTE * 5)).toBe(MINUTE * 5);
  });

  it("rounds to the nearest minute", () => {
    expect(snapMin(MINUTE + 29)).toBe(MINUTE);
    expect(snapMin(MINUTE + 31)).toBe(MINUTE * 2);
  });

  it("rounds halfway up", () => {
    expect(snapMin(MINUTE + 30)).toBe(MINUTE * 2);
  });
});
