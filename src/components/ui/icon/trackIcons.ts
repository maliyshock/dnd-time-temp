import type { TrackIcon } from "../../../state/types";
import type { IconComponent } from "./IconFrame";
import { CompassIcon } from "./glyphs/compass";
import { ScrollIcon } from "./glyphs/scroll";
import { SwordsIcon } from "./glyphs/swords";
import { CakeIcon } from "./glyphs/cake";
import { GlobeIcon } from "./glyphs/globe";
import { CalendarIcon } from "./glyphs/calendar";

export const TRACK_ICONS: Record<TrackIcon, IconComponent> = {
  compass: CompassIcon,
  scroll: ScrollIcon,
  swords: SwordsIcon,
  cake: CakeIcon,
  globe: GlobeIcon,
  calendar: CalendarIcon,
};

export const TRACK_ICON_KINDS = Object.keys(TRACK_ICONS) as TrackIcon[];
