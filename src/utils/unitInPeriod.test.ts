import { describe, expect, test } from "vitest";
import { unitInPeriod } from "./unitInPeriod";
import { DAY, HOUR, MINUTE, MONTH, YEAR } from "../constants/time";

const WEEK = DAY * 7;

describe("unitInPeriod — day-of-month (0-based)", () => {
  test.each`
    seconds                                  | unit             | per             | expected
    ${0}                                     | ${DAY}   | ${MONTH} | ${0}
    ${MONTH}                         | ${DAY}   | ${0}             | ${30}
    ${MONTH}                         | ${WEEK}          | ${0}             | ${4}
    ${DAY - 1}                       | ${DAY}   | ${MONTH} | ${0}
    ${DAY}                           | ${DAY}   | ${MONTH} | ${1}
    ${DAY * 2 + 123}                 | ${DAY}   | ${MONTH} | ${2}
    ${MONTH - 1}                     | ${DAY}   | ${MONTH} | ${29}
    ${MONTH}                         | ${DAY}   | ${MONTH} | ${0}
    ${MONTH + DAY * 3 + 123} | ${DAY}   | ${MONTH} | ${3}
  `("seconds=$seconds unit=$unit per=$per -> $expected", ({ seconds, unit, per, expected }) => {
    expect(unitInPeriod({ seconds, unit, per })).toBe(expected);
  });
});

describe("unitInPeriod — absolute day", () => {
  test("year + months count from epoch", () => {
    expect(unitInPeriod({ seconds: YEAR * 12 + 3 * MONTH, unit: DAY, per: 0 })).toBe(4410);
  });
});

describe("unitInPeriod — minute-of-hour (0-based)", () => {
  test.each`
    seconds | expected
    ${0}    | ${0}
    ${59}   | ${0}
    ${60}   | ${1}
    ${3599} | ${59}
    ${3600} | ${0}
    ${3661} | ${1}
  `("seconds=$seconds -> $expected", ({ seconds, expected }) => {
    expect(unitInPeriod({ seconds, unit: MINUTE, per: HOUR })).toBe(expected);
  });
});

describe("unitInPeriod — default per = day", () => {
  test.each`
    seconds  | expected
    ${0}     | ${0}
    ${3599}  | ${0}
    ${3600}  | ${1}
    ${86399} | ${23}
    ${86400} | ${0}
    ${90061} | ${1}
  `("seconds=$seconds -> $expected", ({ seconds, expected }) => {
    expect(unitInPeriod({ seconds, unit: HOUR })).toBe(expected);
  });
});

describe("unitInPeriod — seconds in day", () => {
  test.each`
    seconds  | expected
    ${0}     | ${0}
    ${3599}  | ${3599}
    ${86400} | ${0}
    ${90061} | ${3661}
  `("seconds=$seconds -> $expected", ({ seconds, expected }) => {
    expect(unitInPeriod({ seconds })).toBe(expected);
  });
});

describe("unitInPeriod — month-of-year (0-based)", () => {
  test.each`
    seconds                  | expected
    ${0}                     | ${0}
    ${MONTH - 1}             | ${0}
    ${MONTH}                 | ${1}
    ${MONTH * 2 + 123}       | ${2}
    ${MONTH * 11}            | ${11}
    ${YEAR - 1}              | ${11}
    ${YEAR}                  | ${0}
    ${YEAR + MONTH * 3 + 10} | ${3}
  `("seconds=$seconds -> $expected", ({ seconds, expected }) => {
    expect(unitInPeriod({ seconds, unit: MONTH, per: YEAR })).toBe(expected);
  });
});
