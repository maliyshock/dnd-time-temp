import { describe, it, expect } from "vitest";
import { defaultTracks } from "./defaultTracks";

describe("defaultTracks", () => {
  it("returns the 4 default tracks in order with their icons", () => {
    expect(defaultTracks().map((track) => [track.name, track.icon])).toEqual([
      ["Travel & Exploration", "compass"],
      ["Quests & Objectives", "scroll"],
      ["Threats & Encounters", "swords"],
      ["Birthdays", "cake"],
    ]);
  });

  it("gives each track a distinct id", () => {
    const tracks = defaultTracks();

    expect(new Set(tracks.map((track) => track.id)).size).toBe(tracks.length);
  });

  it("generates fresh ids on every call", () => {
    const first = defaultTracks();
    const second = defaultTracks();

    for (let index = 0; index < first.length; index += 1) {
      expect(first[index].id).not.toBe(second[index].id);
    }
  });
});
