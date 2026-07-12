import { DAY, HOUR, MINUTE, MONTH, YEAR } from "../constants/time";
import { getTimeByUnit } from "./getTimeByUnit";

export type Time = {
  totalSeconds: number;
  hours: number;
  minutes: number;
  seconds: number;
  days: number;
  months: number;
  years: number;
};

export function getNow(totalSeconds?: number): Time {
  const now = new Date();
  const realTime = now.getHours() * HOUR + now.getMinutes() * MINUTE + now.getSeconds();
  const timeInSeconds = totalSeconds ?? realTime;

  const hours = getTimeByUnit({ seconds: timeInSeconds, unit: HOUR, per: DAY });
  const minutes = getTimeByUnit({ seconds: timeInSeconds, unit: MINUTE, per: HOUR });
  const seconds = getTimeByUnit({ seconds: timeInSeconds, per: MINUTE });
  const days = getTimeByUnit({ seconds: timeInSeconds, unit: DAY, per: MONTH });
  const months = getTimeByUnit({ seconds: timeInSeconds, unit: MONTH, per: YEAR });
  const years = Math.floor(timeInSeconds / YEAR);

  return {
    totalSeconds: timeInSeconds,
    hours,
    minutes,
    seconds,
    days,
    months,
    years,
  };
}
