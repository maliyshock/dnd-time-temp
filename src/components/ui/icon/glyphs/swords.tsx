import { IconFrame, type IconProps } from "../IconFrame";

export const SwordsIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.5" fill="none" stroke-linecap="round">
      <line x1="3.5" y1="3.5" x2="12.5" y2="12.5" />
      <line x1="12.5" y1="3.5" x2="3.5" y2="12.5" />
      <line x1="4.5" y1="11" x2="6" y2="12.5" />
      <line x1="10" y1="12.5" x2="11.5" y2="11" />
    </g>
  </IconFrame>
);
