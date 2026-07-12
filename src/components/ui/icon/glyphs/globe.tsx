import { IconFrame, type IconProps } from "../IconFrame";

export const GlobeIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round">
      <circle cx="8" cy="8" r="6" />
      <ellipse cx="8" cy="8" rx="2.6" ry="6" />
      <line x1="2" y1="8" x2="14" y2="8" />
    </g>
  </IconFrame>
);
