import { ceilToUnit } from "./ceilToUnit";
import { floorToUnit } from "../../../utils/floorToUnit";

type UnitTicksInRangeArgs = {
  fromSec: number;
  toSec: number;
  unitSec: number;
};

/** Absolute start seconds of every whole unit (day, hour, …) covering
    [fromSec, toSec]: from the floored start to the ceiled end inclusive. */
export function unitTicksInRange({ fromSec, toSec, unitSec }: UnitTicksInRangeArgs): number[] {
  const firstTick = floorToUnit(fromSec, unitSec);
  const lastTick = ceilToUnit(toSec, unitSec);
  const tickCount = (lastTick - firstTick) / unitSec + 1;

  return Array.from({ length: tickCount }, (_, index) => firstTick + index * unitSec);
}
