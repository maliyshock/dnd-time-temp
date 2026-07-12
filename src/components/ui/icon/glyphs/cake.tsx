import { IconFrame, type IconProps } from "../IconFrame";

export const CakeIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round">
      <rect x="3" y="7" width="10" height="6" rx="1.5" />
      <line x1="8" y1="7" x2="8" y2="4.5" />
      <circle cx="8" cy="3.2" r="1" fill="currentColor" stroke="none" />
    </g>
  </IconFrame>
);
