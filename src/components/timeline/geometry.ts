// Shared timeline geometry — single source for the row/bar metrics used by both
// the panel (Timeline) and the event bars (EventBar). Mirrors time-tracker:
// ROW_H = TRACK_HEIGHT (constants.ts); bars inset vertically by
// INTERNAL_VERTICAL_PADDING inside their row.

export const ROW_H = 40;
const BAR_INSET = 3;

export const BAR_TOP = BAR_INSET;
export const BAR_H = ROW_H - BAR_INSET * 2;
