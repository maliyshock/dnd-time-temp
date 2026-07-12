import { IconFrame, type IconProps } from "../IconFrame";

export const WarnIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="8" cy="8" r="6.5" />
      <line x1="8" y1="4.8" x2="8" y2="8.8" />
      <circle cx="8" cy="11.2" r="0.9" fill="currentColor" stroke="none" />
    </g>
  </IconFrame>
);
