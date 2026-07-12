import type { TimeFormat } from "../state/types";
import { MINUTE, HOUR, DAY, MONTH, YEAR, MONTHS_NAMES } from "../constants/time";

export type DateParts = {
  year: number;
  /** 0-11 */
  month: number;
  /** 1-30 */
  day: number;
  hour: number;
  minute: number;
  second: number;
};

export function toParts(totalSec: number): DateParts {
  const wholeSec = Math.max(0, Math.floor(totalSec));
  const year = Math.floor(wholeSec / YEAR);
  let remaining = wholeSec - year * YEAR;
  const month = Math.floor(remaining / MONTH);

  remaining -= month * MONTH;
  const day = Math.floor(remaining / DAY) + 1;

  remaining -= (day - 1) * DAY;
  const hour = Math.floor(remaining / HOUR);

  remaining -= hour * HOUR;
  const minute = Math.floor(remaining / MINUTE);
  const second = remaining - minute * MINUTE;

  
return { year, month, day, hour, minute, second };
}

export function fromParts(parts: DateParts): number {
  return (
    parts.year * YEAR +
    parts.month * MONTH +
    (parts.day - 1) * DAY +
    parts.hour * HOUR +
    parts.minute * MINUTE +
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

  
return `${parts.day} of ${MONTHS_NAMES[parts.month]}, Year ${parts.year}`;
}

/** "14 of January, 1245" */
export function formatDateMedium(totalSec: number): string {
  const parts = toParts(totalSec);

  
return `${parts.day} of ${MONTHS_NAMES[parts.month]}, ${parts.year}`;
}

/** "14.01.1245" — day.month.year; day/month zero-padded, year as-is. */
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
