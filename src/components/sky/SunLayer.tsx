// SunLayer.tsx — the sun on its day arc (spec §4.4.3), ported from
// design/project/planet-viz.jsx:193-209. The orbit is an ellipse centered on
// the planet: rx hugs the sky width, ry is capped so the zenith clears the
// top of the band. Clicking the sun plays the "fire" sound (spec §4.5.2).

import { createMemo, Show, type JSX } from "solid-js";
import { sunStateAt } from "../../lib/skymath";
import { sunFire } from "../../audio/sfx";

const SUN_SIZE = 58;

export function SunLayer(props: {
  cx: () => number;
  cy: () => number;
  w: () => number;
  h: () => number;
  gameSec: () => number;
  visible: () => boolean;
}): JSX.Element {
  const state = createMemo(() => sunStateAt((props.gameSec() % 86400) / 3600));

  const pos = createMemo(() => {
    const rad = (state().alpha * Math.PI) / 180;
    const rx = 0.4 * props.w();
    const ry = Math.max(60, props.cy() - 70);
    return {
      x: props.cx() + rx * Math.sin(rad),
      y: props.cy() - ry * Math.cos(rad),
    };
  });

  return (
    <Show when={props.visible() && state().opacity > 0}>
      <div
        onClick={() => sunFire()}
        style={{
          position: "absolute",
          left: `${pos().x - SUN_SIZE / 2}px`,
          top: `${pos().y - SUN_SIZE / 2}px`,
          width: `${SUN_SIZE}px`,
          height: `${SUN_SIZE}px`,
          "border-radius": "50%",
          background: "#FFD66B",
          opacity: String(state().opacity),
          "box-shadow": "0 0 52px 20px rgba(255,214,107,0.5)",
          "pointer-events": "auto",
          cursor: "pointer",
          "z-index": "1",
        }}
      />
    </Show>
  );
}
