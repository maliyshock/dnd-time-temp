import type { Track, TrackIcon } from "../../types";
import { uid } from "../../../utils/uid";

const DEFAULT_TRACK_DEFS: ReadonlyArray<{ name: string; icon: TrackIcon }> = [
  { name: "Travel & Exploration", icon: "compass" },
  { name: "Quests & Objectives", icon: "scroll" },
  { name: "Threats & Encounters", icon: "swords" },
  { name: "Birthdays", icon: "cake" },
];

export function defaultTracks(): Track[] {
  return DEFAULT_TRACK_DEFS.map((trackDef) => ({ id: uid(), name: trackDef.name, icon: trackDef.icon }));
}
