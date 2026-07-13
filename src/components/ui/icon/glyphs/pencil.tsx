import { IconFrame, type IconProps } from "../IconFrame";

export const PencilIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <line x1="3" y1="13" x2="5.5" y2="12.4" />
      <line x1="3.6" y1="10.5" x2="3" y2="13" />
      <line x1="3.6" y1="10.5" x2="11" y2="3" />
      <line x1="5.5" y1="12.4" x2="13" y2="5" />
      <line x1="11" y1="3" x2="13" y2="5" />
    </g>
  </IconFrame>
);
