import { IconFrame, type IconProps } from "../IconFrame";

export const EllipsisVerticalIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 24 24" {...props}>
    <g stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="12" cy="12" r="1" />
      <circle cx="12" cy="5" r="1" />
      <circle cx="12" cy="19" r="1" />
    </g>
  </IconFrame>
);
