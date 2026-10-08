import type { JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import type { IconComponent, IconProps as GlyphProps } from "./IconFrame";
import { CakeIcon } from "./glyphs/cake";
import { CalendarIcon } from "./glyphs/calendar";
import { CheckIcon } from "./glyphs/check";
import { ChevronLeftIcon } from "./glyphs/chevron-left";
import { ChevronRightIcon } from "./glyphs/chevron-right";
import { CloseIcon } from "./glyphs/close";
import { CompassIcon } from "./glyphs/compass";
import { DiceIcon } from "./glyphs/dice";
import { EllipsisVerticalIcon } from "./glyphs/ellipsis-vertical";
import { EyeOffIcon } from "./glyphs/eye-off";
import { GearIcon } from "./glyphs/gear";
import { GlobeIcon } from "./glyphs/globe";
import { ListIcon } from "./glyphs/list";
import { PencilIcon } from "./glyphs/pencil";
import { PlusIcon } from "./glyphs/plus";
import { ScrollIcon } from "./glyphs/scroll";
import { SignpostIcon } from "./glyphs/signpost";
import { SwordsIcon } from "./glyphs/swords";
import { TrashIcon } from "./glyphs/trash";
import { WarnIcon } from "./glyphs/warn";

const ICON_VARIANTS = {
  "cake": CakeIcon,
  "calendar": CalendarIcon,
  "check": CheckIcon,
  "chevron-left": ChevronLeftIcon,
  "chevron-right": ChevronRightIcon,
  "close": CloseIcon,
  "compass": CompassIcon,
  "dice": DiceIcon,
  "ellipsis-vertical": EllipsisVerticalIcon,
  "eye-off": EyeOffIcon,
  "gear": GearIcon,
  "globe": GlobeIcon,
  "list": ListIcon,
  "pencil": PencilIcon,
  "plus": PlusIcon,
  "scroll": ScrollIcon,
  "signpost": SignpostIcon,
  "swords": SwordsIcon,
  "trash": TrashIcon,
  "warn": WarnIcon,
} satisfies Record<string, IconComponent>;

export type IconVariant = keyof typeof ICON_VARIANTS;
export type { IconSize } from "./IconFrame";

export type IconProps = GlyphProps & {
  variant: IconVariant;
};

export function Icon(props: IconProps): JSX.Element {
  return <Dynamic component={ICON_VARIANTS[props.variant]} size={props.size} color={props.color} />;
}
