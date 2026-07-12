import { describe, it, expect } from "vitest";
import { MINUTE, HOUR } from "../../../constants/time";
import { MIN_EVENT_DUR_SEC } from "../constants";
import { resizeRightPreview } from "./resizeRightPreview";

describe("resizeRightPreview", () => {
  it("grows the duration by the dragged delta", () => {
    expect(resizeRightPreview(HOUR, MINUTE * 15)).toBe(HOUR + MINUTE * 15);
  });

  it("snaps the duration to the nearest minute", () => {
    expect(resizeRightPreview(HOUR, MINUTE + 29)).toBe(HOUR + MINUTE);
    expect(resizeRightPreview(HOUR, MINUTE + 31)).toBe(HOUR + MINUTE * 2);
  });

  it("never lets the duration drop below the minimum", () => {
    expect(resizeRightPreview(MINUTE * 5, -HOUR)).toBe(MIN_EVENT_DUR_SEC);
  });
});
