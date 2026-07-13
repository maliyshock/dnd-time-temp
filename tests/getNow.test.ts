import { describe, it, expect } from "vitest";

import { DAY, HOUR, MINUTE, MONTH, YEAR } from "../src/constants/time";
import { getNow } from "../src/utils/getNow";

function buildTotalSeconds(parts: {
  years?: number;
  months?: number;
  days?: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
}): number {
  const years = parts.years ?? 0;
  const months = parts.months ?? 0;
  const days = parts.days ?? 0;
  const hours = parts.hours ?? 0;
  const minutes = parts.minutes ?? 0;
  const seconds = parts.seconds ?? 0;

  return years * YEAR + months * MONTH + days * DAY + hours * HOUR + minutes * MINUTE + seconds;
}

describe("getNow(totalSeconds)", () => {
  it("splits totalSeconds into years/months/days/hours/minutes/seconds", () => {
    const totalSeconds = buildTotalSeconds({
      years: 2,
      months: 3,
      days: 4,
      hours: 5,
      minutes: 6,
      seconds: 7,
    });

    expect(getNow(totalSeconds)).toEqual({
      totalSeconds,
      years: 2,
      months: 3,
      days: 4,
      hours: 5,
      minutes: 6,
      seconds: 7,
    });
  });

  it("uses modulo for time-of-day (hours/minutes/seconds reset after DAY)", () => {
    const totalSeconds = buildTotalSeconds({ days: 1, hours: 2, minutes: 3, seconds: 4 });

    const now = getNow(totalSeconds);

    expect(now.hours).toBe(2);
    expect(now.minutes).toBe(3);
    expect(now.seconds).toBe(4);
  });

  it("uses modulo for day-in-month and month-in-year", () => {
    const totalSeconds = buildTotalSeconds({
      years: 10,
      months: 7,
      days: 12,
      hours: 23,
      minutes: 59,
      seconds: 58,
    });

    const now = getNow(totalSeconds);

    expect(now.years).toBe(10);
    expect(now.months).toBe(7);
    expect(now.days).toBe(12);
    expect(now.hours).toBe(23);
    expect(now.minutes).toBe(59);
    expect(now.seconds).toBe(58);
  });

  it("handles boundaries correctly (exact unit starts)", () => {
    const cases = [
      {
        name: "start of minute",
        totalSeconds: buildTotalSeconds({ seconds: 0 }),
        expected: { hours: 0, minutes: 0, seconds: 0 },
      },
      {
        name: "start of hour",
        totalSeconds: buildTotalSeconds({ hours: 1, minutes: 0, seconds: 0 }),
        expected: { hours: 1, minutes: 0, seconds: 0 },
      },
      {
        name: "start of day",
        totalSeconds: buildTotalSeconds({ days: 1, hours: 0, minutes: 0, seconds: 0 }),
        expected: { hours: 0, minutes: 0, seconds: 0 },
      },
    ];

    for (const testCase of cases) {
      const now = getNow(testCase.totalSeconds);

      expect(now.hours, testCase.name).toBe(testCase.expected.hours);
      expect(now.minutes, testCase.name).toBe(testCase.expected.minutes);
      expect(now.seconds, testCase.name).toBe(testCase.expected.seconds);
    }
  });
});
