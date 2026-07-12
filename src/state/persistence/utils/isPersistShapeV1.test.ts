import { describe, it, expect } from "vitest";
import { isPersistShapeV1 } from "./isPersistShapeV1";

describe("isPersistShapeV1", () => {
  it("accepts an object tagged v === 1", () => {
    expect(isPersistShapeV1({ v: 1 })).toBe(true);
    expect(isPersistShapeV1({ v: 1, worlds: [], settings: {}, consent: null })).toBe(true);
  });

  it("rejects an object with a different or missing version tag", () => {
    expect(isPersistShapeV1({ v: 2 })).toBe(false);
    expect(isPersistShapeV1({ v: "1" })).toBe(false);
    expect(isPersistShapeV1({ worlds: [] })).toBe(false);
    expect(isPersistShapeV1({})).toBe(false);
  });

  it("rejects non-objects", () => {
    expect(isPersistShapeV1(null)).toBe(false);
    expect(isPersistShapeV1(undefined)).toBe(false);
    expect(isPersistShapeV1("v")).toBe(false);
    expect(isPersistShapeV1(1)).toBe(false);
    expect(isPersistShapeV1(true)).toBe(false);
  });

  it("rejects an array even when it has no version tag", () => {
    expect(isPersistShapeV1([])).toBe(false);
    expect(isPersistShapeV1([{ v: 1 }])).toBe(false);
  });
});
