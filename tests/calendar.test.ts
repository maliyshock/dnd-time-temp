// @vitest-environment node
import { describe, it, expect } from "vitest";
import { MINUTE, HOUR, DAY, MONTH, YEAR, MONTHS_NAMES } from "../src/constants/time";
import {
  clockPieces,
  formatClock,
  formatClockShort,
  formatDateLong,
  formatDateMedium,
  formatDateShort,
  formatDuration,
} from "../src/utils/calendar";
import { getNow } from "../src/utils/getNow";
import { mulberry32 } from "../src/utils/rng";
import { generateWorldName } from "../src/utils/generateWorldName";

// 14 of January, Year 1245, 11:42:07
const T_REF =
  1245 * YEAR + 0 * MONTH + 13 * DAY + 11 * HOUR + 42 * MINUTE + 7;

describe("calendar constants", () => {
  it("has the fixed fantasy calendar units", () => {
    expect(MINUTE).toBe(60);
    expect(HOUR).toBe(3600);
    expect(DAY).toBe(86400);
    expect(MONTH).toBe(2592000);
    expect(YEAR).toBe(31104000);
  });

  it("has 12 earth month names, January..December", () => {
    expect(MONTHS_NAMES).toHaveLength(12);
    expect(MONTHS_NAMES[0]).toBe("January");
    expect(MONTHS_NAMES[11]).toBe("December");
  });
});

describe("getNow — calendar decomposition (0-based day/month)", () => {
  it("maps 0 to the epoch: Year 0, January, day index 0, 00:00:00", () => {
    expect(getNow(0)).toMatchObject({ years: 0, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it("maps the last second of day 1", () => {
    expect(getNow(86399)).toMatchObject({ years: 0, months: 0, days: 0, hours: 23, minutes: 59, seconds: 59 });
  });

  it("maps the reference moment 14 Jan 1245 11:42:07 (day index 13)", () => {
    expect(getNow(T_REF)).toMatchObject({ years: 1245, months: 0, days: 13, hours: 11, minutes: 42, seconds: 7 });
  });

  it("floors fractional seconds", () => {
    expect(getNow(0.999)).toMatchObject({ days: 0, hours: 0, minutes: 0, seconds: 0 });
    expect(getNow(T_REF + 0.5).seconds).toBe(7);
  });

  it("never produces 31-day months or leap anomalies (30-day months always)", () => {
    const lastOfFeb = 2 * MONTH - 1;

    expect(getNow(lastOfFeb)).toMatchObject({ years: 0, months: 1, days: 29, hours: 23, minutes: 59, seconds: 59 });
    expect(getNow(lastOfFeb + 1)).toMatchObject({ years: 0, months: 2, days: 0, hours: 0, minutes: 0, seconds: 0 });
  });

  it("rolls over December 30 23:59:59 into the next year", () => {
    const lastOfYear3 = 4 * YEAR - 1;

    expect(getNow(lastOfYear3)).toMatchObject({ years: 3, months: 11, days: 29, hours: 23, minutes: 59, seconds: 59 });
    expect(getNow(lastOfYear3 + 1)).toMatchObject({ years: 4, months: 0, days: 0, hours: 0, minutes: 0, seconds: 0 });
  });
});

describe("clockPieces", () => {
  const at = (hour: number, minute: number, second: number) =>
    hour * HOUR + minute * MINUTE + second;

  it("returns padded segments and empty meridiem in 24h", () => {
    expect(clockPieces(at(21, 5, 32), "24h")).toEqual({ hours: "21", minutes: "05", seconds: "32", meridiem: "" });
    expect(clockPieces(at(0, 5, 32), "24h")).toEqual({ hours: "00", minutes: "05", seconds: "32", meridiem: "" });
  });

  it("returns 12h segments with AM/PM meridiem", () => {
    expect(clockPieces(at(21, 5, 32), "12h")).toEqual({ hours: "09", minutes: "05", seconds: "32", meridiem: "PM" });
    expect(clockPieces(at(0, 5, 32), "12h")).toEqual({ hours: "12", minutes: "05", seconds: "32", meridiem: "AM" });
    expect(clockPieces(at(12, 5, 32), "12h")).toEqual({ hours: "12", minutes: "05", seconds: "32", meridiem: "PM" });
    expect(clockPieces(at(13, 5, 32), "12h")).toEqual({ hours: "01", minutes: "05", seconds: "32", meridiem: "PM" });
  });
});

describe("formatClock", () => {
  const at = (hour: number, minute: number, second: number) =>
    hour * HOUR + minute * MINUTE + second;

  it("formats 24h with zero padding", () => {
    expect(formatClock(at(21, 5, 32), "24h")).toBe("21:05:32");
    expect(formatClock(at(0, 5, 32), "24h")).toBe("00:05:32");
    expect(formatClock(at(12, 5, 32), "24h")).toBe("12:05:32");
    expect(formatClock(0, "24h")).toBe("00:00:00");
  });

  it("formats 12h with AM/PM", () => {
    expect(formatClock(at(21, 5, 32), "12h")).toBe("09:05:32 PM");
    expect(formatClock(at(1, 2, 3), "12h")).toBe("01:02:03 AM");
    expect(formatClock(at(11, 59, 59), "12h")).toBe("11:59:59 AM");
  });

  it("12h edge: hour 0 is 12:xx:xx AM", () => {
    expect(formatClock(at(0, 5, 32), "12h")).toBe("12:05:32 AM");
    expect(formatClock(0, "12h")).toBe("12:00:00 AM");
  });

  it("12h edge: hour 12 is 12:xx:xx PM, hour 13 is 01:xx:xx PM", () => {
    expect(formatClock(at(12, 5, 32), "12h")).toBe("12:05:32 PM");
    expect(formatClock(at(13, 5, 32), "12h")).toBe("01:05:32 PM");
  });
});

describe("formatClockShort", () => {
  const at = (hour: number, minute: number, second: number) =>
    hour * HOUR + minute * MINUTE + second;

  it("drops seconds in both formats", () => {
    expect(formatClockShort(at(21, 5, 32), "24h")).toBe("21:05");
    expect(formatClockShort(at(21, 5, 32), "12h")).toBe("09:05 PM");
    expect(formatClockShort(at(0, 7, 1), "24h")).toBe("00:07");
    expect(formatClockShort(at(0, 7, 1), "12h")).toBe("12:07 AM");
    expect(formatClockShort(at(12, 0, 0), "12h")).toBe("12:00 PM");
  });
});

describe("date formats", () => {
  it("formatDateLong", () => {
    expect(formatDateLong(T_REF)).toBe("14 of January, Year 1245");
    expect(formatDateLong(0)).toBe("1 of January, Year 0");
  });

  it("formatDateMedium", () => {
    expect(formatDateMedium(T_REF)).toBe("14 of January, 1245");
    expect(formatDateMedium(0)).toBe("1 of January, 0");
  });

  it("formatDateShort is day.month.year with 2-digit day/month", () => {
    expect(formatDateShort(T_REF)).toBe("14.01.1245");
    expect(formatDateShort(0)).toBe("01.01.0");
    const t = 7 * YEAR + 11 * MONTH + 2 * DAY; // 3 of December, year 7

    expect(formatDateShort(t)).toBe("03.12.7");
  });
});

describe("formatDuration", () => {
  it("seconds", () => {
    expect(formatDuration(45)).toBe("45 s");
    expect(formatDuration(1)).toBe("1 s");
    expect(formatDuration(0)).toBe("0 s");
  });

  it("minutes", () => {
    expect(formatDuration(45 * 60)).toBe("45 min");
    expect(formatDuration(90)).toBe("1 min 30 s");
    expect(formatDuration(180)).toBe("3 min");
  });

  it("hours", () => {
    expect(formatDuration(2 * HOUR)).toBe("2 h");
    expect(formatDuration(HOUR + 30 * MINUTE)).toBe("1 h 30 min");
    // largest unit + one remainder unit only: extra seconds are dropped
    expect(formatDuration(HOUR + 30 * MINUTE + 20)).toBe("1 h 30 min");
  });

  it("days", () => {
    expect(formatDuration(3 * DAY)).toBe("3 d");
    expect(formatDuration(DAY + 4 * HOUR)).toBe("1 d 4 h");
    expect(formatDuration(DAY + 4 * HOUR + 5 * MINUTE)).toBe("1 d 4 h");
  });
});

describe("mulberry32", () => {
  it("is deterministic for a given seed", () => {
    const a = mulberry32(1245);
    const b = mulberry32(1245);
    const seqA = [a(), a(), a(), a(), a()];
    const seqB = [b(), b(), b(), b(), b()];

    expect(seqA).toEqual(seqB);
  });

  it("produces different sequences for different seeds and stays in [0, 1)", () => {
    const a = mulberry32(1);
    const c = mulberry32(2);

    expect(a()).not.toBe(c());
    const r = mulberry32(42);

    for (let i = 0; i < 1000; i++) {
      const v = r();

      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

describe("generateWorldName", () => {
  it("returns a non-empty single-word name starting with an uppercase letter", () => {
    for (let i = 0; i < 200; i++) {
      const name = generateWorldName();
      expect(name.length).toBeGreaterThan(0);

      expect(name).toMatch(/^[A-Z][a-z]*$/);
    }
  });
});
