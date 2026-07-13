import { describe, it, expect } from "vitest";
import { sanitizeSettings } from "./sanitizeSettings";
import { DEFAULT_SETTINGS } from "../../types";

describe("sanitizeSettings", () => {
  it("returns the defaults for non-object input", () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings("nope")).toEqual(DEFAULT_SETTINGS);
    expect(sanitizeSettings(42)).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps every valid persisted value", () => {
    const persisted = {
      timeFormat: "12h",
      showSun: false,
      showStars: false,
      cursorShowsDate: true,
      trackLabelMode: "icon",
    };

    expect(sanitizeSettings(persisted)).toEqual(persisted);
  });

  it("fills the missing keys from defaults", () => {
    expect(sanitizeSettings({ timeFormat: "12h" })).toEqual({ ...DEFAULT_SETTINGS, timeFormat: "12h" });
  });

  it("drops invalid values and falls back to the default per field", () => {
    const sanitized = sanitizeSettings({
      timeFormat: "36h",
      showSun: "yes",
      showStars: 1,
      cursorShowsDate: null,
      trackLabelMode: "everywhere",
    });

    expect(sanitized).toEqual(DEFAULT_SETTINGS);
  });

  it("keeps the valid fields while dropping the invalid ones", () => {
    const sanitized = sanitizeSettings({ timeFormat: "12h", showSun: "yes", trackLabelMode: "hidden" });

    expect(sanitized).toEqual({ ...DEFAULT_SETTINGS, timeFormat: "12h", trackLabelMode: "hidden" });
  });

  it("does not mutate DEFAULT_SETTINGS", () => {
    sanitizeSettings({ showSun: false });
    expect(DEFAULT_SETTINGS.showSun).toBe(true);
  });
});
