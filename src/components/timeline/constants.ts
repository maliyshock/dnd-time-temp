import { MINUTE } from "../../constants/time";
import type { TrackLabelMode } from "../../state/types";

export const MIN_EVENT_DUR_SEC = 1; // TODO: remove this, use constant SECOND directly

export const PANEL_PAD_X = 24;
export const DATE_RAIL_H = 24;
export const RULER_H = 30; // TODO: should be done with SCSS
export const MIN_BAR_W = 14;
export const HOUR_W = 240;
// TODO: look in /Users/denismalyshokpetsdeli.de/other/dnd-time/src/components/timeline/store/useTimeLineStore.ts
// const DEFAULT_DELIMETER_SIZE = 20;
// const unitWidth = DEFAULT_SCALE_SPLIT_COUNT * DEFAULT_DELIMETER_SIZE;
// we set the size of delimeter and set amount of delimeters and get the size of an hour
// hance we can manipulate amount of delimeters or size of them

export const OFFSCREEN_RENDER_BUFFER_PX = 200; //

export const LABEL_W: Record<TrackLabelMode, number> = { full: 256, icon: 56, hidden: 0 };

/** Hour subdivisions in the ruler (12 = one tick every 5 min). */
export const RULER_SPLIT = 12;
/** Nudge each hour cell slightly left so the value reads centered on its tick. */
export const RULER_SHIFT = 4; // TODO: should be done with SCSS
/** Tick slots between the hour value (slot 0) and the next hour (trailing slot). */
export const RULER_TICK_SLOTS = Array.from({ length: RULER_SPLIT - 1 }, (_, index) => index + 1);

export const ADD_SNAP_SEC = 5 * MINUTE;
/** Now-deltas at least this big are discrete jumps, not continuous ticking. */
export const TIME_JUMP_MIN_SEC = MINUTE; // TODO: remove this, use constant MINUTE directly
