import { IconFrame, type IconProps } from "../IconFrame";

export const DiceIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <rect x="2.5" y="2.5" width="11" height="11" rx="3" />
      <circle cx="5.8" cy="5.8" r="1" fill="currentColor" stroke="none" />
      <circle cx="10.2" cy="10.2" r="1" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
    </g>
  </IconFrame>
);
