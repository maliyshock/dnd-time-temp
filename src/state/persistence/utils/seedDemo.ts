import { DEFAULT_SETTINGS, type TimeElement, type World } from "../../types";
import { HOUR } from "../../../constants/time";
import { fromParts } from "../../../utils/calendar";
import { uid } from "../../../utils/uid";
import { DEMO_EVENTS } from "../constants";
import { defaultTracks } from "./defaultTracks";
import type { Snapshot } from "../persistence";

/** First-run demo state: running Tumblewick from 14 Jan 1245, 11:42:07. */
export function seedDemo(nowMs: number = Date.now()): Snapshot {
  const tracks = defaultTracks();
  const dayBase = fromParts({ year: 1245, month: 0, day: 14, hour: 0, minute: 0, second: 0 });
  const events: TimeElement[] = DEMO_EVENTS.map((eventDef) => ({
    id: uid(),
    trackId: tracks[eventDef.track].id,
    title: eventDef.title,
    description: eventDef.description,
    startSec: dayBase + Math.round(eventDef.startH * HOUR),
    durSec: eventDef.durSec,
    color: eventDef.color,
  }));
  const world: World = {
    id: uid(),
    name: "Tumblewick",
    sec: fromParts({ year: 1245, month: 0, day: 14, hour: 11, minute: 42, second: 7 }),
    running: true,
    anchorMs: nowMs,
    tracks,
    events,
  };

  
return {
    activeWorldId: world.id,
    worlds: [world],
    settings: { ...DEFAULT_SETTINGS },
    consent: null,
  };
}
