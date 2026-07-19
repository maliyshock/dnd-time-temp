import { describe, expect, it } from "vitest";
import { DAY, HOUR } from "../../../constants/time";
import { CONTENT_CHUNK_SEC, timelineBounds, type TimelineBounds } from "./timelineBounds";

const window: TimelineBounds = { startSec: 100 * DAY, endSec: 120 * DAY };

describe("timelineBounds", () => {
  it("returns the current window untouched when the span is well inside", () => {
    expect(timelineBounds({ current: window, fromSec: 105 * DAY, toSec: 110 * DAY })).toBe(window);
  });

  it("grows the end by a chunk when the span comes within the edge zone", () => {
    const nearEnd = window.endSec - DAY + HOUR;
    const next = timelineBounds({ current: window, fromSec: nearEnd, toSec: nearEnd });

    expect(next.startSec).toBe(window.startSec);
    expect(next.endSec).toBe(Math.ceil((nearEnd + CONTENT_CHUNK_SEC) / DAY) * DAY);
  });

  it("grows the start day-aligned when the span comes within the edge zone", () => {
    const nearStart = window.startSec + DAY - HOUR;
    const next = timelineBounds({ current: window, fromSec: nearStart, toSec: nearStart });

    expect(next.endSec).toBe(window.endSec);
    expect(next.startSec).toBe(Math.floor((nearStart - CONTENT_CHUNK_SEC) / DAY) * DAY);
    expect(next.startSec % DAY).toBe(0);
  });

  it("clamps the start at 0", () => {
    const nearZero: TimelineBounds = { startSec: 0, endSec: 20 * DAY };

    expect(timelineBounds({ current: nearZero, fromSec: HOUR, toSec: HOUR })).toBe(nearZero);

    const fromZeroWidth = timelineBounds({ current: { startSec: 2 * DAY, endSec: 20 * DAY }, fromSec: 2 * DAY, toSec: 3 * DAY });

    expect(fromZeroWidth.startSec).toBe(0);
  });

  it("re-anchors around a span far beyond the end instead of growing across the gap", () => {
    const farFuture = window.endSec + 100 * DAY;
    const next = timelineBounds({ current: window, fromSec: farFuture, toSec: farFuture });

    expect(next.startSec).toBe(Math.floor((farFuture - CONTENT_CHUNK_SEC) / DAY) * DAY);
    expect(next.endSec).toBe(Math.ceil((farFuture + CONTENT_CHUNK_SEC) / DAY) * DAY);
  });

  it("re-anchors around a span far before the start", () => {
    const farPast = window.startSec - 50 * DAY;
    const next = timelineBounds({ current: window, fromSec: farPast, toSec: farPast });

    expect(next.endSec).toBe(Math.ceil((farPast + CONTENT_CHUNK_SEC) / DAY) * DAY);
    expect(next.startSec).toBe(Math.floor((farPast - CONTENT_CHUNK_SEC) / DAY) * DAY);
  });
});
