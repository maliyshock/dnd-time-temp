import { IconFrame, type IconProps } from "../IconFrame";

export const TrashIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <rect x="4" y="5" width="8" height="9" rx="1.5" />
      <line x1="2.5" y1="5" x2="13.5" y2="5" />
      <line x1="6.5" y1="2.5" x2="9.5" y2="2.5" />
      <line x1="6.5" y1="7.5" x2="6.5" y2="11.5" />
      <line x1="9.5" y1="7.5" x2="9.5" y2="11.5" />
    </g>
  </IconFrame>
);
