import { HOUR } from "../constants/time";

type PxToTime = {
  timeSize?: number;
  unitWidth: number;
  px: number;
};

export function pxToTime({ unitWidth, px, timeSize = HOUR }: PxToTime): number {
  return (px / unitWidth) * timeSize;
}
