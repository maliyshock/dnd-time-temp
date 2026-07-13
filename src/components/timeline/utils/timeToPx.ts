import { HOUR } from "../../../constants/time";

type TimeToPx = {
  timeSize?: number;
  unitWidth: number;
  time: number;
};

export function timeToPx({ unitWidth, time, timeSize = HOUR }: TimeToPx): number {
  return Math.round((unitWidth / timeSize) * time);
}
