// IconBtn — ported from FIconBtn (design/project/final-ui.jsx:114-123), as a
// real <button>: 30px round chip with a 14px icon.

import { FP } from "../../styles/tokens";
import { Icon, type IconKind } from "./icons";

export function IconBtn(props: { kind: IconKind; color?: string; onClick?: () => void; title?: string }) {
  return (
    <button
      type="button"
      title={props.title}
      aria-label={props.title}
      onClick={() => props.onClick?.()}
      style={{
        width: "30px",
        height: "30px",
        "border-radius": "999px",
        background: FP.chip,
        display: "flex",
        "align-items": "center",
        "justify-content": "center",
        "flex-shrink": "0",
      }}
    >
      <Icon kind={props.kind} color={props.color ?? FP.primaryDeep} size={14} />
    </button>
  );
}
