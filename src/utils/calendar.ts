import type { TimeFormat } from "../state/types";
import { MINUTE, HOUR, DAY, MONTHS_NAMES } from "../constants/time";
import { getNow } from "./getNow";

const pad2 = (value: number): string => String(value).padStart(2, "0");

export type ClockPieces = {
  hours: string;
  minutes: string;
  seconds: string;
  meridiem: "" | "AM" | "PM";
};

// returns time in formatted way
export function clockPieces(totalSec: number, fmt: TimeFormat): ClockPieces {
  const { hours, minutes, seconds } = getNow(totalSec);

  if (fmt === "24h") {
    return { hours: pad2(hours), minutes: pad2(minutes), seconds: pad2(seconds), meridiem: "" };
  }

  // 12h rule: hour 0 -> 12 AM, 12 -> 12 PM, 13 -> 01 PM.
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const meridiem = hours < 12 ? "AM" : "PM";

  return { hours: pad2(hour12), minutes: pad2(minutes), seconds: pad2(seconds), meridiem };
}

const meridiemSuffix = (pieces: ClockPieces): string => (pieces.meridiem ? ` ${pieces.meridiem}` : "");

/** "21:05:32" (24h) / "09:05:32 PM" (12h). */
export function formatClock(totalSec: number, fmt: TimeFormat): string {
  const pieces = clockPieces(totalSec, fmt);

  return `${pieces.hours}:${pieces.minutes}:${pieces.seconds}${meridiemSuffix(pieces)}`;
}

/** "21:05" (24h) / "09:05 PM" (12h). */
export function formatClockShort(totalSec: number, fmt: TimeFormat): string {
  const pieces = clockPieces(totalSec, fmt);

  return `${pieces.hours}:${pieces.minutes}${meridiemSuffix(pieces)}`;
}

/** "14 of January, Year 1245" */
export function formatDateLong(totalSec: number): string {
  const { days, months, years } = getNow(totalSec);

  return `${days + 1} of ${MONTHS_NAMES[months]}, Year ${years}`;
}

/** "14 of January, 1245" */
export function formatDateMedium(totalSec: number): string {
  const { days, months, years } = getNow(totalSec);

  return `${days + 1} of ${MONTHS_NAMES[months]}, ${years}`;
}

/** "14.01.1245" — day.month.year; day/month zero-padded, year as-is. */
export function formatDateShort(totalSec: number): string {
  const { days, months, years } = getNow(totalSec);

  return `${pad2(days + 1)}.${pad2(months + 1)}.${years}`;
}

/**
 * Humanized duration: largest unit + one remainder unit, zero remainder omitted.
 * "45 s" · "45 min" · "1 min 30 s" · "2 h" · "1 h 30 min" · "3 d" · "1 d 4 h".
 */
export function formatDuration(durSec: number): string {
  const wholeSec = Math.max(0, Math.floor(durSec));

  if (wholeSec < MINUTE) return `${wholeSec} s`;
  if (wholeSec < HOUR) {
    const minutes = Math.floor(wholeSec / MINUTE);
    const seconds = wholeSec % MINUTE;

    return seconds ? `${minutes} min ${seconds} s` : `${minutes} min`;
  }

  if (wholeSec < DAY) {
    const hours = Math.floor(wholeSec / HOUR);
    const minutes = Math.floor((wholeSec % HOUR) / MINUTE);

    return minutes ? `${hours} h ${minutes} min` : `${hours} h`;
  }

  const days = Math.floor(wholeSec / DAY);
  const hours = Math.floor((wholeSec % DAY) / HOUR);

  return hours ? `${days} d ${hours} h` : `${days} d`;
}
