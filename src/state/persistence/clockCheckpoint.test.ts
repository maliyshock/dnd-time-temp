import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from "vitest";
import { CLOCK_KEY, saveClock, loadClock } from "./clockCheckpoint";
import type { StorageLike } from "./appStorage";

let consoleError: MockInstance;

beforeEach(() => {
  consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  consoleError.mockRestore();
});

function memStorage(initial: Record<string, string> = {}): StorageLike {
  const data = new Map(Object.entries(initial));

  return {
    getItem: k => data.get(k) ?? null,
    setItem: (k, v) => {
      data.set(k, v);
    },
  };
}

describe("clock checkpoint", () => {
  it("round-trips through save and load", () => {
    const storage = memStorage();

    saveClock(storage, { lastActiveWorldId: "w1", lastActiveTime: 5000 });
    expect(loadClock(storage)).toEqual({ lastActiveWorldId: "w1", lastActiveTime: 5000 });
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("returns null silently when no checkpoint is stored (first run)", () => {
    expect(loadClock(memStorage())).toBeNull();
    expect(consoleError).not.toHaveBeenCalled();
  });

  it("reports a broken checkpoint via console.error and returns null", () => {
    const brokenClocks = [
      "{not json",
      '{"worldId":"w-run","sec":5000}', // legacy field names
      '{"lastActiveWorldId":"w-run","lastActiveTime":"5000"}',
      '{"lastActiveWorldId":"w-run","lastActiveTime":1e999}', // Infinity
    ];

    for (const broken of brokenClocks) {
      consoleError.mockClear();
      expect(loadClock(memStorage({ [CLOCK_KEY]: broken })), broken).toBeNull();
      expect(consoleError, broken).toHaveBeenCalled();
    }
  });

  it("saveClock swallows storage errors", () => {
    const broken: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };

    expect(() => saveClock(broken, { lastActiveWorldId: "w-run", lastActiveTime: 1 })).not.toThrow();
  });
});
