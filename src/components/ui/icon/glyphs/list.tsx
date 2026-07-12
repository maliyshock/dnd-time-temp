import { IconFrame, type IconProps } from "../IconFrame";

export const ListIcon = (props: IconProps) => (
  <IconFrame viewBox="0 0 24 24" {...props}>
    <g stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 5h.01" />
      <path d="M3 12h.01" />
      <path d="M3 19h.01" />
      <path d="M8 5h13" />
      <path d="M8 12h13" />
      <path d="M8 19h13" />
    </g>
  </IconFrame>
);
