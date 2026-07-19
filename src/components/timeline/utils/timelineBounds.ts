import { DAY } from "../../../constants/time";
import { ceilToUnit } from "./ceilToUnit";
import { floorToUnit } from "../../../utils/floorToUnit";

export type TimelineBounds = { startSec: number; endSec: number };

/** Grow in whole chunks so extensions (and their scrollLeft compensation) stay rare. */
export const CONTENT_CHUNK_SEC = 3 * DAY;

const EDGE_ZONE_SEC = DAY;

/** Extends the current bounds to fit [fromSec, toSec]. When the span lands far
    outside, rebuilds the bounds around it instead of stretching to reach it, so
    the timeline never grows huge. */
type TimelineBoundsArgs = { current: TimelineBounds; fromSec: number; toSec: number };

export function timelineBounds({ current, fromSec, toSec }: TimelineBoundsArgs): TimelineBounds {
  const grownStart = Math.max(0, floorToUnit(fromSec - CONTENT_CHUNK_SEC, DAY));
  const grownEnd = ceilToUnit(toSec + CONTENT_CHUNK_SEC, DAY);

  const farBeyondEnd = fromSec > current.endSec + CONTENT_CHUNK_SEC;
  const farBeforeStart = toSec < current.startSec - CONTENT_CHUNK_SEC;

  if (farBeyondEnd || farBeforeStart) {
    return { startSec: grownStart, endSec: grownEnd };
  }

  const nearStartEdge = fromSec - EDGE_ZONE_SEC < current.startSec;
  const nearEndEdge = toSec + EDGE_ZONE_SEC > current.endSec;

  const startSec = nearStartEdge ? grownStart : current.startSec;
  const endSec = nearEndEdge ? grownEnd : current.endSec;

  if (startSec === current.startSec && endSec === current.endSec) {
    return current;
  }

  return { startSec, endSec };
}
