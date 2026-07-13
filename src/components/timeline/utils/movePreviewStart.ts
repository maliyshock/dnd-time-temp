import { snapMin } from "./snapMin";

export const movePreviewStart = (origStart: number, deltaSec: number): number =>
  Math.max(0, snapMin(origStart + deltaSec));
