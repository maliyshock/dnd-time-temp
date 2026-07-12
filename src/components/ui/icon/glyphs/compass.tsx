import { IconFrame, type IconProps } from "../IconFrame";

export const CompassIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round">
      <circle cx="8" cy="8" r="6" />
      <polygon points="8,4.5 9.6,9.6 8,8.6 6.4,9.6" fill="currentColor" stroke="none" />
    </g>
  </IconFrame>
);
