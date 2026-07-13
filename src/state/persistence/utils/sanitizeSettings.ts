import { DEFAULT_SETTINGS, type Settings } from "../../types";

/** Keep valid persisted values, fill the rest from defaults (forward-compat). */
export function sanitizeSettings(value: unknown): Settings {
  const settings: Settings = { ...DEFAULT_SETTINGS };

  if (typeof value === "object" && value != null) {
    const raw = value as Record<string, unknown>;

    if (raw.timeFormat === "12h" || raw.timeFormat === "24h") settings.timeFormat = raw.timeFormat;
    if (typeof raw.showSun === "boolean") settings.showSun = raw.showSun;
    if (typeof raw.showStars === "boolean") settings.showStars = raw.showStars;
    if (typeof raw.cursorShowsDate === "boolean") settings.cursorShowsDate = raw.cursorShowsDate;
    if (raw.trackLabelMode === "full" || raw.trackLabelMode === "icon" || raw.trackLabelMode === "hidden")
      settings.trackLabelMode = raw.trackLabelMode;
  }

  
return settings;
}
