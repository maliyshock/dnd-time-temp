import { IconFrame, type IconProps } from "../IconFrame";

export const ChevronLeftIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 16 16" {...props}>
    <g stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="10,3.5 5.5,8 10,12.5" />
    </g>
  </IconFrame>
);
