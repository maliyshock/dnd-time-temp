// Card — ported from FCard (design/project/final-ui.jsx:245-268): white radius
// 24 floating card with title row, body and optional footer.

import { Show, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { IconBtn } from "./IconBtn";

export function Card(props: {
  width?: number;
  title: string;
  onClose?: () => void;
  footer?: JSX.Element;
  children: JSX.Element;
}) {
  return (
    <div
      style={{
        width: `${props.width ?? 440}px`,
        background: FP.panel,
        "border-radius": "24px",
        "box-shadow": FP.shadowFloat,
        "font-family": FP.font,
        overflow: "hidden",
        "box-sizing": "border-box",
        // Never outgrow the viewport: header/footer stay put, body scrolls.
        "max-height": "calc(100vh - 56px)",
        display: "flex",
        "flex-direction": "column",
      }}
    >
      <div
        style={{
          display: "flex",
          "align-items": "center",
          padding: "18px 22px 0",
          gap: "10px",
          "flex-shrink": "0",
        }}
      >
        <div style={{ flex: "1", "font-size": "18px", "font-weight": "600", color: FP.ink }}>{props.title}</div>
        <Show when={props.onClose}>
          <IconBtn kind="close" title="Close" onClick={() => props.onClose?.()} />
        </Show>
      </div>
      <div
        style={{
          padding: "16px 22px 20px",
          display: "flex",
          "flex-direction": "column",
          gap: "14px",
          "overflow-y": "auto",
          "min-height": "0",
        }}
      >
        {props.children}
      </div>
      <Show when={props.footer}>
        <div
          style={{
            display: "flex",
            "align-items": "center",
            gap: "8px",
            padding: "14px 22px 18px",
            "border-top": `1px solid ${FP.lineSoft}`,
            "flex-shrink": "0",
          }}
        >
          {props.footer}
        </div>
      </Show>
    </div>
  );
}
