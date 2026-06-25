import { SEC_PER_DAY } from "./calendar";

interface GetTimeByUnitArgs {
  seconds: number;
  unit?: number;
  per?: number;
}

export function getTimeByUnit({ seconds, unit = 1, per = SEC_PER_DAY }: GetTimeByUnitArgs): number {
  const positionInPeriod = per !== 0 ? seconds % per : seconds;
  return Math.floor(positionInPeriod / unit);
}
