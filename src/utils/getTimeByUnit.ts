import { DAY } from "../constants/time";

type GetTimeByUnitArgs = {
  seconds: number;
  unit?: number;
  per?: number;
};

/** Ordinal of the unit inside a repeating period, not an absolute time:
    hour-of-day is { unit: HOUR, per: DAY }. `per: 0` disables the wrap and
    counts whole units since zero. */
export function getTimeByUnit({ seconds, unit = 1, per = DAY }: GetTimeByUnitArgs): number {
  const positionInPeriod = per !== 0 ? seconds % per : seconds;

  return Math.floor(positionInPeriod / unit);
}
