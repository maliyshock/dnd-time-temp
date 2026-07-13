import { DAY } from "../constants/time";

type UnitInPeriodArgs = {
  seconds: number;
  unit?: number;
  per?: number;
  shouldFloor?: boolean;
};

/** Ordinal of the unit inside a repeating period, not an absolute time:
    hour-of-day is { unit: HOUR, per: DAY }. `per: 0` disables the wrap and
    counts whole units since zero. */
export function unitInPeriod({ seconds, unit = 1, per = DAY, shouldFloor = true }: UnitInPeriodArgs): number {
  const positionInPeriod = per !== 0 ? seconds % per : seconds;

  if (shouldFloor) {
    return Math.floor(positionInPeriod / unit);
  }

  return positionInPeriod / unit;
}
