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
  const wholeSec = Math.max(0, Math.floor(totalSec));
  const year = Math.floor(wholeSec / SEC_PER_YEAR);
  let remaining = wholeSec - year * SEC_PER_YEAR;
  const month = Math.floor(remaining / SEC_PER_MONTH);
  remaining -= month * SEC_PER_MONTH;
  const day = Math.floor(remaining / SEC_PER_DAY) + 1;
  remaining -= (day - 1) * SEC_PER_DAY;
  const hour = Math.floor(remaining / SEC_PER_HOUR);
  remaining -= hour * SEC_PER_HOUR;
  const minute = Math.floor(remaining / SEC_PER_MIN);
  const second = remaining - minute * SEC_PER_MIN;
  return { year, month, day, hour, minute, second };
}

export function fromParts(parts: DateParts): number {
  return (
    parts.year * SEC_PER_YEAR +
    parts.month * SEC_PER_MONTH +
    (parts.day - 1) * SEC_PER_DAY +
    parts.hour * SEC_PER_HOUR +
    parts.minute * SEC_PER_MIN +
    parts.second
  );
}

const pad2 = (value: number): string => String(value).padStart(2, "0");

function clockPieces(totalSec: number, fmt: TimeFormat): { hours: string; minutes: string; seconds: string; suffix: string } {
  const { hour, minute, second } = toParts(totalSec);
  if (fmt === "24h") {
    return { hours: pad2(hour), minutes: pad2(minute), seconds: pad2(second), suffix: "" };
  }
  // 12h rule: hour 0 -> 12 AM, 12 -> 12 PM, 13 -> 01 PM.
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour < 12 ? "AM" : "PM";
  return { hours: pad2(hour12), minutes: pad2(minute), seconds: pad2(second), suffix: ` ${ampm}` };
}

/** "21:05:32" (24h) / "09:05:32 PM" (12h). */
export function formatClock(totalSec: number, fmt: TimeFormat): string {
  const pieces = clockPieces(totalSec, fmt);
  return `${pieces.hours}:${pieces.minutes}:${pieces.seconds}${pieces.suffix}`;
}

/** "21:05" (24h) / "09:05 PM" (12h). */
export function formatClockShort(totalSec: number, fmt: TimeFormat): string {
  const pieces = clockPieces(totalSec, fmt);
  return `${pieces.hours}:${pieces.minutes}${pieces.suffix}`;
}

/** "14 of January, Year 1245" */
export function formatDateLong(totalSec: number): string {
  const parts = toParts(totalSec);
  return `${parts.day} of ${MONTHS[parts.month]}, Year ${parts.year}`;
}

/** "14 of January, 1245" */
export function formatDateMedium(totalSec: number): string {
  const parts = toParts(totalSec);
  return `${parts.day} of ${MONTHS[parts.month]}, ${parts.year}`;
}

/** "14.01.1245" — day.month.year (§4.1.2); day/month zero-padded, year as-is. */
export function formatDateShort(totalSec: number): string {
  const parts = toParts(totalSec);
  return `${pad2(parts.day)}.${pad2(parts.month + 1)}.${parts.year}`;
}

/**
 * Humanized duration: largest unit + one remainder unit, zero remainder omitted.
 * "45 s" · "45 min" · "1 min 30 s" · "2 h" · "1 h 30 min" · "3 d" · "1 d 4 h".
 */
export function formatDuration(durSec: number): string {
  const wholeSec = Math.max(0, Math.floor(durSec));
  if (wholeSec < SEC_PER_MIN) return `${wholeSec} s`;
  if (wholeSec < SEC_PER_HOUR) {
    const minutes = Math.floor(wholeSec / SEC_PER_MIN);
    const seconds = wholeSec % SEC_PER_MIN;
    return seconds ? `${minutes} min ${seconds} s` : `${minutes} min`;
  }
  if (wholeSec < SEC_PER_DAY) {
    const hours = Math.floor(wholeSec / SEC_PER_HOUR);
    const minutes = Math.floor((wholeSec % SEC_PER_HOUR) / SEC_PER_MIN);
    return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
  }
  const days = Math.floor(wholeSec / SEC_PER_DAY);
  const hours = Math.floor((wholeSec % SEC_PER_DAY) / SEC_PER_HOUR);
  return hours ? `${days} d ${hours} h` : `${days} d`;
}
