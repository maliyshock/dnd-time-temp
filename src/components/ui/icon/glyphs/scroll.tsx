import { IconFrame, type IconProps } from "../IconFrame";

export const ScrollIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round">
      <rect x="3.5" y="3" width="9" height="10" rx="1.5" />
      <line x1="6" y1="6" x2="10" y2="6" />
      <line x1="6" y1="8.5" x2="10" y2="8.5" />
    </g>
  </IconFrame>
);
