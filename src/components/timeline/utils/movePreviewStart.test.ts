import { describe, it, expect } from "vitest";
import { MINUTE, HOUR } from "../../../constants/time";
import { movePreviewStart } from "./movePreviewStart";

describe("movePreviewStart", () => {
  it("shifts the start by the dragged delta", () => {
    expect(movePreviewStart(HOUR, MINUTE * 10)).toBe(HOUR + MINUTE * 10);
  });

  it("snaps the shifted start to the nearest minute", () => {
    expect(movePreviewStart(HOUR, MINUTE + 29)).toBe(HOUR + MINUTE);
    expect(movePreviewStart(HOUR, MINUTE + 31)).toBe(HOUR + MINUTE * 2);
  });

  it("clamps the start at zero when dragged before the day start", () => {
    expect(movePreviewStart(MINUTE * 5, -HOUR)).toBe(0);
  });
});
