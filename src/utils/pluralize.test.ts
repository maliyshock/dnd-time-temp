import { describe, it, expect } from "vitest";
import { pluralize } from "./pluralize";

describe("pluralize", () => {
  it("keeps the singular form for a count of one", () => {
    expect(pluralize(1, "event")).toBe("1 event");
  });

  it("appends 's' for any other count", () => {
    expect(pluralize(0, "event")).toBe("0 events");
    expect(pluralize(2, "event")).toBe("2 events");
    expect(pluralize(42, "track")).toBe("42 tracks");
  });
});
