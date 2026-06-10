// @vitest-environment node
import { describe, it, expect } from "vitest";
import {
  SEC_PER_MIN,
  SEC_PER_HOUR,
  SEC_PER_DAY,
  SEC_PER_MONTH,
  SEC_PER_YEAR,
  MONTHS,
  toParts,
  fromParts,
  formatClock,
  formatClockShort,
  formatDateLong,
  formatDateMedium,
  formatDateShort,
  formatDuration,
  type DateParts,
} from "../src/lib/calendar";
import { mulberry32 } from "../src/lib/rng";
import { randomWorldName } from "../src/lib/names";

// 14 of January, Year 1245, 11:42:07
const T_REF =
  1245 * SEC_PER_YEAR + 0 * SEC_PER_MONTH + 13 * SEC_PER_DAY + 11 * SEC_PER_HOUR + 42 * SEC_PER_MIN + 7;

describe("calendar constants", () => {
  it("has the fixed fantasy calendar units", () => {
    expect(SEC_PER_MIN).toBe(60);
    expect(SEC_PER_HOUR).toBe(3600);
    expect(SEC_PER_DAY).toBe(86400);
    expect(SEC_PER_MONTH).toBe(2592000);
    expect(SEC_PER_YEAR).toBe(31104000);
  });

  it("has 12 earth month names, January..December", () => {
    expect(MONTHS).toHaveLength(12);
    expect(MONTHS[0]).toBe("January");
    expect(MONTHS[11]).toBe("December");
  });
});

describe("toParts", () => {
  it("maps 0 to the epoch: Year 0, 1 of January, 00:00:00", () => {
    expect(toParts(0)).toEqual({ year: 0, month: 0, day: 1, hour: 0, minute: 0, second: 0 });
  });

  it("maps the last second of day 1", () => {
    expect(toParts(86399)).toEqual({ year: 0, month: 0, day: 1, hour: 23, minute: 59, second: 59 });
  });

  it("maps the reference moment 14 Jan 1245 11:42:07", () => {
    expect(toParts(T_REF)).toEqual({ year: 1245, month: 0, day: 14, hour: 11, minute: 42, second: 7 });
  });

  it("floors fractional seconds first", () => {
    expect(toParts(0.999)).toEqual({ year: 0, month: 0, day: 1, hour: 0, minute: 0, second: 0 });
    expect(toParts(T_REF + 0.5).second).toBe(7);
  });

  it("never produces 31-day months or leap anomalies (30-day months always)", () => {
    // last second of February (month 1) of year 0
    const lastOfFeb = 2 * SEC_PER_MONTH - 1;
    expect(toParts(lastOfFeb)).toEqual({ year: 0, month: 1, day: 30, hour: 23, minute: 59, second: 59 });
    // next second is 1 of March
    expect(toParts(lastOfFeb + 1)).toEqual({ year: 0, month: 2, day: 1, hour: 0, minute: 0, second: 0 });
  });

  it("rolls over December 30 23:59:59 into the next year", () => {
    const lastOfYear3 = 4 * SEC_PER_YEAR - 1;
    expect(toParts(lastOfYear3)).toEqual({ year: 3, month: 11, day: 30, hour: 23, minute: 59, second: 59 });
    expect(toParts(lastOfYear3 + 1)).toEqual({ year: 4, month: 0, day: 1, hour: 0, minute: 0, second: 0 });
  });
});

describe("fromParts / round-trip", () => {
  it("maps the epoch parts to 0", () => {
    expect(fromParts({ year: 0, month: 0, day: 1, hour: 0, minute: 0, second: 0 })).toBe(0);
  });

  it("maps 14 Jan 1245 11:42:07 to the exact second count", () => {
    const p: DateParts = { year: 1245, month: 0, day: 14, hour: 11, minute: 42, second: 7 };
    expect(fromParts(p)).toBe(38725645327);
    expect(fromParts(p)).toBe(T_REF);
    expect(toParts(38725645327)).toEqual(p);
  });

  it("round-trips fromParts(toParts(x)) === x for assorted values", () => {
    const samples = [
      0,
      1,
      59,
      86399,
      86400,
      SEC_PER_MONTH,
      SEC_PER_YEAR - 1,
      SEC_PER_YEAR,
      // large mid-year value: 17 of June, Year 1245, 13:07:09
      1245 * SEC_PER_YEAR + 5 * SEC_PER_MONTH + 16 * SEC_PER_DAY + 13 * SEC_PER_HOUR + 7 * SEC_PER_MIN + 9,
      T_REF,
      9999 * SEC_PER_YEAR + 11 * SEC_PER_MONTH + 29 * SEC_PER_DAY + 23 * SEC_PER_HOUR + 59 * SEC_PER_MIN + 59,
    ];
    for (const x of samples) {
      expect(fromParts(toParts(x))).toBe(x);
    }
  });
});

describe("formatClock", () => {
  const at = (hour: number, minute: number, second: number) =>
    hour * SEC_PER_HOUR + minute * SEC_PER_MIN + second;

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
    hour * SEC_PER_HOUR + minute * SEC_PER_MIN + second;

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
    const t = 7 * SEC_PER_YEAR + 11 * SEC_PER_MONTH + 2 * SEC_PER_DAY; // 3 of December, year 7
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
    expect(formatDuration(2 * SEC_PER_HOUR)).toBe("2 h");
    expect(formatDuration(SEC_PER_HOUR + 30 * SEC_PER_MIN)).toBe("1 h 30 min");
    // largest unit + one remainder unit only: extra seconds are dropped
    expect(formatDuration(SEC_PER_HOUR + 30 * SEC_PER_MIN + 20)).toBe("1 h 30 min");
  });

  it("days", () => {
    expect(formatDuration(3 * SEC_PER_DAY)).toBe("3 d");
    expect(formatDuration(SEC_PER_DAY + 4 * SEC_PER_HOUR)).toBe("1 d 4 h");
    expect(formatDuration(SEC_PER_DAY + 4 * SEC_PER_HOUR + 5 * SEC_PER_MIN)).toBe("1 d 4 h");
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

describe("randomWorldName", () => {
  it("returns a non-empty capitalized name and is deterministic with a seeded rng", () => {
    const n1 = randomWorldName(mulberry32(7));
    const n2 = randomWorldName(mulberry32(7));
    expect(n1).toBe(n2);
    expect(n1.length).toBeGreaterThan(0);
    expect(n1[0]).toBe(n1[0].toUpperCase());
  });

  it("generates one- and two-word names over many draws, all well-formed", () => {
    const rand = mulberry32(1337);
    let sawOneWord = false;
    let sawTwoWord = false;
    for (let i = 0; i < 200; i++) {
      const name = randomWorldName(rand);
      expect(name).toMatch(/^[A-Z][a-z]+( [A-Z][a-z]+)?$/);
      if (name.includes(" ")) sawTwoWord = true;
      else sawOneWord = true;
    }
    expect(sawOneWord).toBe(true);
    expect(sawTwoWord).toBe(true);
  });

  it("uses Math.random by default without throwing", () => {
    expect(typeof randomWorldName()).toBe("string");
  });
});
