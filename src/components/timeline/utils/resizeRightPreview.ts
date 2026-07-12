import { MIN_EVENT_DUR_SEC } from "../constants";
import { snapMin } from "./snapMin";

export const resizeRightPreview = (origDur: number, deltaSec: number): number =>
  Math.max(MIN_EVENT_DUR_SEC, snapMin(origDur + deltaSec));
