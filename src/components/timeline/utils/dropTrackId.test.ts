import { describe, it, expect } from "vitest";
import { dropTrackId } from "./dropTrackId";

const TRACKS = [{ id: "track-a" }, { id: "track-b" }, { id: "track-c" }];
const ORIGIN_ID = "track-a";

describe("dropTrackId", () => {
  it("returns the target row's track id", () => {
    expect(dropTrackId({ row: 1, tracks: TRACKS, originTrackId: ORIGIN_ID })).toBe("track-b");
  });

  it("keeps the origin track when no target row is set", () => {
    expect(dropTrackId({ row: null, tracks: TRACKS, originTrackId: ORIGIN_ID })).toBe(ORIGIN_ID);
  });

  it("keeps the origin track when the row is out of bounds", () => {
    expect(dropTrackId({ row: TRACKS.length, tracks: TRACKS, originTrackId: ORIGIN_ID })).toBe(ORIGIN_ID);
  });
});
