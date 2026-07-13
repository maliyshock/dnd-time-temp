import { DAY, HOUR, MINUTE, MONTH, YEAR } from "../constants/time";
import { unitInPeriod } from "./unitInPeriod";

export type Time = {
  totalSeconds: number;
  hours: number;
  minutes: number;
  seconds: number;
  days: number;
  months: number;
  years: number;
};

export function getNow(totalSeconds: number): Time {
  const hours = unitInPeriod({ seconds: totalSeconds, unit: HOUR, per: DAY });
  const minutes = unitInPeriod({ seconds: totalSeconds, unit: MINUTE, per: HOUR });
  const seconds = unitInPeriod({ seconds: totalSeconds, per: MINUTE });
  const days = unitInPeriod({ seconds: totalSeconds, unit: DAY, per: MONTH });
  const months = unitInPeriod({ seconds: totalSeconds, unit: MONTH, per: YEAR });
  const years = Math.floor(totalSeconds / YEAR);

  return {
    totalSeconds,
    hours,
    minutes,
    seconds,
    days,
    months,
    years,
  };
}
