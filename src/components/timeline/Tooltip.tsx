import { onMount, Show, createSignal, type JSX } from "solid-js";
import type { TimeElement, TimeFormat } from "../../state/types";
import { formatClockShort, formatDuration } from "../../utils/calendar";
import styles from "./Tooltip.module.scss";

const EDGE_PAD = 8;
const TAIL_INSET = 14;

export type TooltipProps = {
  event: TimeElement;
  timeFormat: () => TimeFormat;
  /** Bar left / width in chart coords — the card centers on the bar. */
  barX: () => number;
  barW: () => number;
  /** Bar top / bottom in chart coords — the anchor for above/below placement. */
  barTop: () => number;
  barBottom: () => number;
  /** Chart width — the card is clamped to stay inside [0, chartW]. */
  chartW: () => number;
  placement: () => "above" | "below";
};

export function Tooltip(props: TooltipProps): JSX.Element {
  let cardEl: HTMLDivElement | undefined;
  const [cardW, setCardW] = createSignal(0);

  onMount(() => {
    if (cardEl !== undefined) setCardW(cardEl.offsetWidth);
  });

  const above = () => props.placement() === "above";
  const barCenter = () => props.barX() + props.barW() / 2;

  // Center the card on the bar, then clamp so a narrow bar near an edge never
  // pushes it out of the chart; the diamond keeps pointing at the bar center.
  const left = () => {
    const width = cardW();
    const maxLeft = Math.max(EDGE_PAD, props.chartW() - width - EDGE_PAD);
    return Math.min(Math.max(barCenter() - width / 2, EDGE_PAD), maxLeft);
  };
  const tailLeft = () =>
    Math.min(Math.max(barCenter() - left(), TAIL_INSET), Math.max(TAIL_INSET, cardW() - TAIL_INSET));

  const range = () =>
    `${formatClockShort(props.event.startSec, props.timeFormat())} → ${formatClockShort(
      props.event.startSec + props.event.durSec,
      props.timeFormat(),
    )} · ${formatDuration(props.event.durSec)}`;

  return (
    <div
      ref={cardEl}
      class={styles.card}
      classList={{
        [styles.above]: above(),
        [styles.below]: !above(),
        [styles.ready]: cardW() > 0,
      }}
      style={{
        left: `${left()}px`,
        top: `${above() ? props.barTop() - 9 : props.barBottom() + 9}px`,
        "--ev-bg": `var(--ev-${props.event.color}-bg)`,
        "--ev-text": `var(--ev-${props.event.color}-text)`,
      }}
    >
      <div class={styles.title}>{props.event.title}</div>
      <Show when={props.event.description !== ""}>
        <div class={styles.desc}>{props.event.description}</div>
      </Show>
      <div class={styles.range}>{range()}</div>
      <div class={styles.tail} style={{ left: `${tailLeft() - 5}px` }} />
    </div>
  );
}
