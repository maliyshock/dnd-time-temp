type RangesOverlapArgs = {
  aFrom: number;
  aTo: number;
  bFrom: number;
  bTo: number;
};

/** True when the two ranges share more than a single edge point. */
export const rangesOverlap = ({ aFrom, aTo, bFrom, bTo }: RangesOverlapArgs): boolean => aFrom < bTo && bFrom < aTo;
