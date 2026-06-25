// Sky.tsx — the world visualization band (spec §4.4): day-cycle gradient
// background, star field, sun, clouds and the rotating planet, with a slot
// for the clock block. Composition ported from planet-demo-app.jsx; the
// planet + clock layout follows SkyMock in design/project/mock-shared.jsx
// (centered flex row, gap 56). Sun orbit and cloud orbits are centered on
// the measured planet center.

import {
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onMount,
  Show,
  type JSX,
} from "solid-js";
import { skyAt, starAlphaAt } from "../../lib/skymath";
import { Planet } from "./Planet";
import { SunLayer } from "./SunLayer";
import { StarField } from "./StarField";
import { Clouds } from "./Clouds";
import styles from "./Sky.module.scss";

export function Sky(props: {
  gameSec: () => number;
  animSec: () => number;
  running: () => boolean;
  showSun: () => boolean;
  showStars: () => boolean;
  onTogglePlay: () => void;
  children?: JSX.Element;
}): JSX.Element {
  let containerRef: HTMLDivElement | undefined;
  let planetWrapRef: HTMLDivElement | undefined;
  let childrenWrapRef: HTMLDivElement | undefined;

  const [w, setW] = createSignal(0);
  const [h, setH] = createSignal(0);
  const [cx, setCx] = createSignal(0);
  const [cy, setCy] = createSignal(0);

  const hourOfDay = () => (props.gameSec() % 86400) / 3600;
  const sky = createMemo(() => skyAt(hourOfDay()));
  const skyGradient = createMemo(() => {
    const colors = sky();
    return `linear-gradient(${colors.ang}deg, ${colors.top} 0%, ${colors.bot} 100%)`;
  });
  const starAlpha = createMemo(() => starAlphaAt(hourOfDay()));

  // Planet diameter: 48% of the band height, snapped to the 16px pixel grid.
  const planetSize = createMemo(() =>
    Math.max(96, Math.min(192, Math.round((h() * 0.48) / 16) * 16)),
  );

  const measure = () => {
    if (!containerRef || !planetWrapRef) return;
    const c = containerRef.getBoundingClientRect();
    setW(containerRef.clientWidth);
    setH(containerRef.clientHeight);
    const p = planetWrapRef.getBoundingClientRect();
    setCx(p.left + p.width / 2 - c.left);
    setCy(p.top + p.height / 2 - c.top);
  };

  onMount(() => {
    const ro = new ResizeObserver(measure);
    if (containerRef) ro.observe(containerRef);
    if (planetWrapRef) ro.observe(planetWrapRef);
    if (childrenWrapRef) ro.observe(childrenWrapRef);
    onCleanup(() => ro.disconnect());
  });

  // Re-measure when the planet diameter changes (the flex row re-centers).
  createEffect(() => {
    planetSize();
    measure();
  });

  return (
    <div
      ref={containerRef}
      data-testid="sky"
      class={styles.root}
      data-paused={!props.running() ? "true" : undefined}
      style={{ "--sky-gradient": skyGradient() }}
    >
      <Show when={props.showStars()}>
        <StarField w={w} h={h} alpha={starAlpha} running={props.running} />
      </Show>
      <SunLayer
        cx={cx}
        cy={cy}
        w={w}
        h={h}
        gameSec={props.gameSec}
        visible={props.showSun}
      />
      <Clouds
        animSec={props.animSec}
        gameSec={props.gameSec}
        cx={cx}
        cy={cy}
        planetSize={planetSize}
        zBehind={1}
        zFront={4}
      />
      {/* Planet + clock block: centered row. The row itself is click-through;
          z-indices interleave with the cloud groups (behind 1 / front 4). */}
      <div
        style={{
          position: "absolute",
          inset: "0",
          display: "flex",
          "align-items": "center",
          "justify-content": "center",
          gap: "56px",
          "pointer-events": "none",
        }}
      >
        <div
          ref={planetWrapRef}
          style={{ position: "relative", "z-index": "3", "pointer-events": "auto" }}
        >
          <Planet
            size={planetSize}
            gameSec={props.gameSec}
            running={props.running}
            onToggle={props.onTogglePlay}
            auraColor={() => sky().bot}
          />
        </div>
        <div
          ref={childrenWrapRef}
          style={{ position: "relative", "z-index": "10", "pointer-events": "auto" }}
        >
          {props.children}
        </div>
      </div>
    </div>
  );
}
