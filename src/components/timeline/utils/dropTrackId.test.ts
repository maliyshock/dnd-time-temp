import { describe, it, expect } from "vitest";
import { dropTrackId } from "./dropTrackId";

const TRACKS = [{ id: "track-a" }, { id: "track-b" }, { id: "track-c" }];
const ORIGIN_ID = "track-a";

describe("dropTrackId", () => {
  it("returns the target row's track id", () => {
    expect(dropTrackId(1, TRACKS, ORIGIN_ID)).toBe("track-b");
  });

  it("keeps the origin track when no target row is set", () => {
    expect(dropTrackId(null, TRACKS, ORIGIN_ID)).toBe(ORIGIN_ID);
  });

  it("keeps the origin track when the row is out of bounds", () => {
    expect(dropTrackId(TRACKS.length, TRACKS, ORIGIN_ID)).toBe(ORIGIN_ID);
  });
});
