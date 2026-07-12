import { DAY } from "../constants/time";

type GetTimeByUnitArgs = {
  seconds: number;
  unit?: number;
  per?: number;
};

export function getTimeByUnit({ seconds, unit = 1, per = DAY }: GetTimeByUnitArgs): number {
  const positionInPeriod = per !== 0 ? seconds % per : seconds;

  
return Math.floor(positionInPeriod / unit);
}
