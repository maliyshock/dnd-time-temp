// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  SKY_KEYS,
  clamp01,
  hexLerp,
  skyAt,
  starAlphaAt,
  sunStateAt,
} from "../src/lib/skymath";

describe("hexLerp", () => {
  it("returns the first color at t=0 as rgb()", () => {
    expect(hexLerp("#16224E", "#3A4E8C", 0)).toBe("rgb(22,34,78)");
  });

  it("returns the second color at t=1 as rgb()", () => {
    expect(hexLerp("#16224E", "#3A4E8C", 1)).toBe("rgb(58,78,140)");
  });

  it("rounds channel-wise at the midpoint", () => {
    // 0x4F=79→0x6E=110 ⇒ round(94.5)=95; 0xA8=168→0xC3=195 ⇒ round(181.5)=182; 0xE8=232→0xF2=242 ⇒ 237
    expect(hexLerp("#4FA8E8", "#6EC3F2", 0.5)).toBe("rgb(95,182,237)");
  });
});

describe("clamp01", () => {
  it("clamps below 0", () => expect(clamp01(-3)).toBe(0));
  it("clamps above 1", () => expect(clamp01(7)).toBe(1));
  it("passes values inside [0,1]", () => expect(clamp01(0.25)).toBe(0.25));
});

describe("SKY_KEYS", () => {
  it("has 9 keypoints from 00:00 to 24:00", () => {
    expect(SKY_KEYS).toHaveLength(9);
    expect(SKY_KEYS[0]).toEqual({ h: 0, top: "#16224E", bot: "#3A4E8C", ang: 200 });
    expect(SKY_KEYS[8]).toEqual({ h: 24, top: "#16224E", bot: "#3A4E8C", ang: 200 });
  });
});

describe("skyAt", () => {
  it("returns the exact midnight gradient at h=0", () => {
    expect(skyAt(0)).toEqual({
      top: "rgb(22,34,78)",
      bot: "rgb(58,78,140)",
      ang: 200,
    });
  });

  it("returns the exact midpoint lerp of the 06:00 and 07:00 keypoints at h=6.5", () => {
    const s = skyAt(6.5);
    expect(s.top).toBe(hexLerp("#4FA8E8", "#6EC3F2", 0.5));
    expect(s.bot).toBe(hexLerp("#8ED1F7", "#CDEDFB", 0.5));
    expect(s.ang).toBe(180);
  });

  it("approaches the midnight colors just before 24:00", () => {
    const s = skyAt(23.999);
    expect(s.top).toBe("rgb(22,34,78)");
    expect(s.bot).toBe("rgb(58,78,140)");
    expect(s.ang).toBeCloseTo(200, 6);
  });
});

describe("starAlphaAt", () => {
  it("is 1 deep in the night (h=4)", () => expect(starAlphaAt(4)).toBe(1));
  it("is 0.5 halfway through the dawn ramp (h=5.5)", () =>
    expect(starAlphaAt(5.5)).toBe(0.5));
  it("is 0 during the day (h=12)", () => expect(starAlphaAt(12)).toBe(0));
  it("is 0.5 halfway through the dusk ramp (h=19)", () =>
    expect(starAlphaAt(19)).toBe(0.5));
  it("is 1 after the dusk ramp (h=20)", () => expect(starAlphaAt(20)).toBe(1));
});

describe("sunStateAt", () => {
  it("starts the day arc at alpha −135 (h=5.5)", () => {
    expect(sunStateAt(5.5).alpha).toBe(-135);
  });

  it("is at zenith alpha 0 at h=12.25", () => {
    expect(sunStateAt(12.25).alpha).toBe(0);
  });

  it("ends the day arc at alpha 135 (h=19)", () => {
    expect(sunStateAt(19).alpha).toBe(135);
  });

  it("is invisible at midnight", () => {
    expect(sunStateAt(0).opacity).toBe(0);
  });

  it("is fully visible at noon", () => {
    expect(sunStateAt(12).opacity).toBe(1);
  });

  it("is quarter-faded right at the dawn edge (h=5.5)", () => {
    expect(sunStateAt(5.5).opacity).toBeCloseTo(0.25, 10);
  });
});
