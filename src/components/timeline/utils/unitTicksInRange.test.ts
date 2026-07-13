import { describe, expect, it } from "vitest";
import { DAY, HOUR } from "../../../constants/time";
import { unitTicksInRange } from "./unitTicksInRange";

describe("unitTicksInRange", () => {
  it("lists every unit start from the floored range start to the ceiled range end", () => {
    expect(unitTicksInRange({ fromSec: DAY + HOUR, toSec: 2 * DAY + HOUR, unitSec: DAY })).toEqual([DAY, 2 * DAY, 3 * DAY]);
  });

  it("keeps exact unit boundaries as-is on both ends", () => {
    expect(unitTicksInRange({ fromSec: DAY, toSec: 2 * DAY, unitSec: DAY })).toEqual([DAY, 2 * DAY]);
  });

  it("covers a range inside one unit with both surrounding ticks", () => {
    expect(unitTicksInRange({ fromSec: HOUR + 1, toSec: HOUR + 2, unitSec: HOUR })).toEqual([HOUR, 2 * HOUR]);
  });

  it("returns a single tick for a zero-length range on a boundary", () => {
    expect(unitTicksInRange({ fromSec: HOUR, toSec: HOUR, unitSec: HOUR })).toEqual([HOUR]);
  });
});
