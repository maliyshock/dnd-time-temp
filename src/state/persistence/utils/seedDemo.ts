import { DEFAULT_SETTINGS, type TimeElement, type World } from "../../types";
import { DAY, HOUR, MINUTE, YEAR } from "../../../constants/time";
import { uid } from "../../../utils/uid";
import { DEMO_EVENTS, DEMO_START_DAY, ERA_YEAR } from "../constants";
import { defaultTracks } from "./defaultTracks";
import type { Snapshot } from "../persistence";

/** First-run demo state: running Tumblewick from 14 Jan 1245, 11:42:07. */
export function seedDemo(nowMs: number = Date.now()): Snapshot {
  const tracks = defaultTracks();
  const dayBase = ERA_YEAR * YEAR + (DEMO_START_DAY - 1) * DAY;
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
    sec: dayBase + 11 * HOUR + 42 * MINUTE + 7,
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
