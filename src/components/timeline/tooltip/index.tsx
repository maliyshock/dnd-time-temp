import { onMount, createSignal, type JSX } from "solid-js";
import styles from "./Tooltip.module.scss";

const EDGE_PAD = 8;
const TAIL_INSET = 14;
const ANCHOR_GAP = 9;
const TAIL_HALF = 5;

export type TooltipProps = {
  /** Anchor left / width in container coords — the card centers on the anchor. */
  anchorX: () => number;
  anchorW: () => number;
  /** Anchor top / bottom in container coords — the edge for above/below placement. */
  anchorTop: () => number;
  anchorBottom: () => number;
  /** Visible window width — the card is clamped to stay inside it. */
  containerW: () => number;
  /** Visible window left edge in container coords (a scrolled container passes its scroll offset). */
  containerLeft: () => number;
  placement: () => "above" | "below";
  style?: () => JSX.CSSProperties;
  children: JSX.Element;
};

export function Tooltip(props: TooltipProps): JSX.Element {
  let cardEl: HTMLDivElement | undefined;
  const [cardW, setCardW] = createSignal(0);

  onMount(() => {
    if (cardEl !== undefined) setCardW(cardEl.offsetWidth);
  });

  const above = () => props.placement() === "above";
  const center = () => props.anchorX() + props.anchorW() / 2;
  const left = () => {
    const minLeft = props.containerLeft() + EDGE_PAD;
    const maxLeft = Math.max(minLeft, props.containerLeft() + props.containerW() - cardW() - EDGE_PAD);


return Math.min(Math.max(center() - cardW() / 2, minLeft), maxLeft);
  };

  const tail = () =>
    Math.min(Math.max(center() - left(), TAIL_INSET), Math.max(TAIL_INSET, cardW() - TAIL_INSET));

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
        ...props.style?.(),
        left: `${left()}px`,
        top: `${above() ? props.anchorTop() - ANCHOR_GAP : props.anchorBottom() + ANCHOR_GAP}px`,
      }}
    >
      {props.children}
      <div class={styles.tail} style={{ left: `${tail() - TAIL_HALF}px` }} />
    </div>
  );
}
