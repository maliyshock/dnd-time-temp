import { describe, expect, test } from "vitest";
import { getTimeByUnit } from "../src/lib/getTimeByUnit";
import { SEC_PER_DAY, SEC_PER_HOUR, SEC_PER_MIN, SEC_PER_MONTH, SEC_PER_YEAR } from "../src/lib/calendar";

const WEEK = SEC_PER_DAY * 7;

describe("getTimeByUnit — day-of-month (0-based)", () => {
  test.each`
    seconds                                  | unit             | per             | expected
    ${0}                                     | ${SEC_PER_DAY}   | ${SEC_PER_MONTH} | ${0}
    ${SEC_PER_MONTH}                         | ${SEC_PER_DAY}   | ${0}             | ${30}
    ${SEC_PER_MONTH}                         | ${WEEK}          | ${0}             | ${4}
    ${SEC_PER_DAY - 1}                       | ${SEC_PER_DAY}   | ${SEC_PER_MONTH} | ${0}
    ${SEC_PER_DAY}                           | ${SEC_PER_DAY}   | ${SEC_PER_MONTH} | ${1}
    ${SEC_PER_DAY * 2 + 123}                 | ${SEC_PER_DAY}   | ${SEC_PER_MONTH} | ${2}
    ${SEC_PER_MONTH - 1}                     | ${SEC_PER_DAY}   | ${SEC_PER_MONTH} | ${29}
    ${SEC_PER_MONTH}                         | ${SEC_PER_DAY}   | ${SEC_PER_MONTH} | ${0}
    ${SEC_PER_MONTH + SEC_PER_DAY * 3 + 123} | ${SEC_PER_DAY}   | ${SEC_PER_MONTH} | ${3}
  `("seconds=$seconds unit=$unit per=$per -> $expected", ({ seconds, unit, per, expected }) => {
    expect(getTimeByUnit({ seconds, unit, per })).toBe(expected);
  });
});

describe("getTimeByUnit — absolute day", () => {
  test("year + months count from epoch", () => {
    expect(getTimeByUnit({ seconds: SEC_PER_YEAR * 12 + 3 * SEC_PER_MONTH, unit: SEC_PER_DAY, per: 0 })).toBe(4410);
  });
});

describe("getTimeByUnit — minute-of-hour (0-based)", () => {
  test.each`
    seconds | expected
    ${0}    | ${0}
    ${59}   | ${0}
    ${60}   | ${1}
    ${3599} | ${59}
    ${3600} | ${0}
    ${3661} | ${1}
  `("seconds=$seconds -> $expected", ({ seconds, expected }) => {
    expect(getTimeByUnit({ seconds, unit: SEC_PER_MIN, per: SEC_PER_HOUR })).toBe(expected);
  });
});

describe("getTimeByUnit — default per = day", () => {
  test.each`
    seconds  | expected
    ${0}     | ${0}
    ${3599}  | ${0}
    ${3600}  | ${1}
    ${86399} | ${23}
    ${86400} | ${0}
    ${90061} | ${1}
  `("seconds=$seconds -> $expected", ({ seconds, expected }) => {
    expect(getTimeByUnit({ seconds, unit: SEC_PER_HOUR })).toBe(expected);
  });
});

describe("getTimeByUnit — seconds in day", () => {
  test.each`
    seconds  | expected
    ${0}     | ${0}
    ${3599}  | ${3599}
    ${86400} | ${0}
    ${90061} | ${3661}
  `("seconds=$seconds -> $expected", ({ seconds, expected }) => {
    expect(getTimeByUnit({ seconds })).toBe(expected);
  });
});
