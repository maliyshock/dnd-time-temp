// Fixed fantasy calendar (spec §4.1.1): 60 s/min, 60 min/h, 24 h/day,
// 30 days/month (always), 12 months/year, no leap years.
// Absolute time = game seconds (>= 0) from epoch "Year 0, 1 of January, 00:00:00".

import type { TimeFormat } from "../state/types";

export const SEC_PER_MIN = 60;
export const SEC_PER_HOUR = 3600;
export const SEC_PER_DAY = 86400;
export const SEC_PER_MONTH = 2592000; // 30 days
export const SEC_PER_YEAR = 31104000; // 12 months

export const MONTHS: string[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export interface DateParts {
  year: number;
  /** 0-11 */
  month: number;
  /** 1-30 */
  day: number;
  hour: number;
  minute: number;
  second: number;
}

export function toParts(totalSec: number): DateParts {
  const s = Math.max(0, Math.floor(totalSec));
  const year = Math.floor(s / SEC_PER_YEAR);
  let rem = s - year * SEC_PER_YEAR;
  const month = Math.floor(rem / SEC_PER_MONTH);
  rem -= month * SEC_PER_MONTH;
  const day = Math.floor(rem / SEC_PER_DAY) + 1;
  rem -= (day - 1) * SEC_PER_DAY;
  const hour = Math.floor(rem / SEC_PER_HOUR);
  rem -= hour * SEC_PER_HOUR;
  const minute = Math.floor(rem / SEC_PER_MIN);
  const second = rem - minute * SEC_PER_MIN;
  return { year, month, day, hour, minute, second };
}

export function fromParts(p: DateParts): number {
  return (
    p.year * SEC_PER_YEAR +
    p.month * SEC_PER_MONTH +
    (p.day - 1) * SEC_PER_DAY +
    p.hour * SEC_PER_HOUR +
    p.minute * SEC_PER_MIN +
    p.second
  );
}

const pad2 = (n: number): string => String(n).padStart(2, "0");

function clockPieces(totalSec: number, fmt: TimeFormat): { h: string; m: string; s: string; suffix: string } {
  const { hour, minute, second } = toParts(totalSec);
  if (fmt === "24h") {
    return { h: pad2(hour), m: pad2(minute), s: pad2(second), suffix: "" };
  }
  // 12h rule: hour 0 -> 12 AM, 12 -> 12 PM, 13 -> 01 PM.
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? "AM" : "PM";
  return { h: pad2(h12), m: pad2(minute), s: pad2(second), suffix: ` ${ampm}` };
}

/** "21:05:32" (24h) / "09:05:32 PM" (12h). */
export function formatClock(totalSec: number, fmt: TimeFormat): string {
  const c = clockPieces(totalSec, fmt);
  return `${c.h}:${c.m}:${c.s}${c.suffix}`;
}

/** "21:05" (24h) / "09:05 PM" (12h). */
export function formatClockShort(totalSec: number, fmt: TimeFormat): string {
  const c = clockPieces(totalSec, fmt);
  return `${c.h}:${c.m}${c.suffix}`;
}

/** "14 of January, Year 1245" */
export function formatDateLong(totalSec: number): string {
  const p = toParts(totalSec);
  return `${p.day} of ${MONTHS[p.month]}, Year ${p.year}`;
}

/** "14 of January, 1245" */
export function formatDateMedium(totalSec: number): string {
  const p = toParts(totalSec);
  return `${p.day} of ${MONTHS[p.month]}, ${p.year}`;
}

/** "14.01.1245" — day.month.year (§4.1.2); day/month zero-padded, year as-is. */
export function formatDateShort(totalSec: number): string {
  const p = toParts(totalSec);
  return `${pad2(p.day)}.${pad2(p.month + 1)}.${p.year}`;
}

/**
 * Humanized duration: largest unit + one remainder unit, zero remainder omitted.
 * "45 s" · "45 min" · "1 min 30 s" · "2 h" · "1 h 30 min" · "3 d" · "1 d 4 h".
 */
export function formatDuration(durSec: number): string {
  const d = Math.max(0, Math.floor(durSec));
  if (d < SEC_PER_MIN) return `${d} s`;
  if (d < SEC_PER_HOUR) {
    const min = Math.floor(d / SEC_PER_MIN);
    const s = d % SEC_PER_MIN;
    return s ? `${min} min ${s} s` : `${min} min`;
  }
  if (d < SEC_PER_DAY) {
    const h = Math.floor(d / SEC_PER_HOUR);
    const min = Math.floor((d % SEC_PER_HOUR) / SEC_PER_MIN);
    return min ? `${h} h ${min} min` : `${h} h`;
  }
  const days = Math.floor(d / SEC_PER_DAY);
  const h = Math.floor((d % SEC_PER_DAY) / SEC_PER_HOUR);
  return h ? `${days} d ${h} h` : `${days} d`;
}
