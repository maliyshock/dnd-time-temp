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
  /** Container width — the card is clamped to stay inside [0, containerW]. */
  containerW: () => number;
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
    const maxLeft = Math.max(EDGE_PAD, props.containerW() - cardW() - EDGE_PAD);

    
return Math.min(Math.max(center() - cardW() / 2, EDGE_PAD), maxLeft);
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
