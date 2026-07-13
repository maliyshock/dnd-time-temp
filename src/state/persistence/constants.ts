import { HOUR } from "../../constants/time";
import type { EventColor } from "../types";

export const ERA_YEAR = 1245;
export const DEMO_START_DAY = 14;

type DemoEventDef = {
  track: number;
  startH: number;
  durSec: number;
  title: string;
  color: EventColor;
  description: string;
};

export const DEMO_EVENTS: ReadonlyArray<DemoEventDef> = [
  {
    track: 0,
    startH: 8,
    durSec: 5 * HOUR,
    title: "Road to Phandalin",
    color: "blue",
    description: "The long road south — dust, milestones and one suspicious toll bridge.",
  },
  { track: 0, startH: 15.5, durSec: HOUR, title: "River crossing", color: "mint", description: "" },
  {
    track: 1,
    startH: 10,
    durSec: HOUR,
    title: "Meet the mayor",
    color: "yellow",
    description: "Harbin Wester expects the party at the townmaster's hall.",
  },
  { track: 1, startH: 17, durSec: 1800, title: "Deliver the letter", color: "green", description: "" },
  {
    track: 2,
    startH: 12.25,
    durSec: 2700,
    title: "Goblin ambush",
    color: "tomato",
    description:
      "Rolling boulders block the road. Three goblins on the ridge, one hiding under the bridge with a horn.",
  },
  { track: 2, startH: 22, durSec: 2 * HOUR, title: "Night raid", color: "grape", description: "" },
  { track: 3, startH: 9, durSec: 180, title: "Eldon's nameday", color: "sky", description: "" },
];
