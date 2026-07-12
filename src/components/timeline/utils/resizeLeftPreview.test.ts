import { describe, it, expect } from "vitest";
import { MINUTE, HOUR } from "../../../constants/time";
import { MIN_EVENT_DUR_SEC } from "../constants";
import { resizeLeftPreview } from "./resizeLeftPreview";

describe("resizeLeftPreview", () => {
  it("moves the start while keeping the end fixed", () => {
    const preview = resizeLeftPreview(HOUR, HOUR, MINUTE * 10);

    expect(preview).toEqual({ start: HOUR + MINUTE * 10, dur: HOUR - MINUTE * 10 });
    expect(preview.start + preview.dur).toBe(HOUR * 2);
  });

  it("snaps the new start to the nearest minute", () => {
    expect(resizeLeftPreview(HOUR, HOUR, MINUTE + 29).start).toBe(HOUR + MINUTE);
    expect(resizeLeftPreview(HOUR, HOUR, MINUTE + 31).start).toBe(HOUR + MINUTE * 2);
  });

  it("clamps the start at zero when dragged before the day start", () => {
    expect(resizeLeftPreview(MINUTE * 5, HOUR, -HOUR)).toEqual({ start: 0, dur: HOUR + MINUTE * 5 });
  });

  it("keeps the minimum duration when dragged past the end", () => {
    const endSec = HOUR * 2;
    const preview = resizeLeftPreview(HOUR, HOUR, HOUR * 3);

    expect(preview).toEqual({ start: endSec - MIN_EVENT_DUR_SEC, dur: MIN_EVENT_DUR_SEC });
  });
});
