import { MIN_EVENT_DUR_SEC } from "../constants";
import { snapMin } from "./snapMin";

export type ResizeLeftPreview = {
  start: number;
  dur: number;
};

export const resizeLeftPreview = (origStart: number, origDur: number, deltaSec: number): ResizeLeftPreview => {
  const endSec = origStart + origDur;
  const start = Math.min(Math.max(snapMin(origStart + deltaSec), 0), endSec - MIN_EVENT_DUR_SEC);

  return { start, dur: endSec - start };
};
