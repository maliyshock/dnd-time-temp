import { IconFrame, type IconProps } from "../IconFrame";

export const PlusIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 24 24" {...props}>
    <g stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </g>
  </IconFrame>
);
