// One event bar on the timeline. Shape/typography follow
// time-tracker TimeElement (EventBar.module.scss); geometry is shared via
// ./geometry.
//
// Pointer-event drag with capture and a 3px threshold separating click
// (→ edit dialog) from drag. Grab zones: within 8px of the left/right edge →
// resize (shrunk to a third of the bar for narrow bars so every bar stays
// resizable), else move. Move snaps to 60s, keeps duration, clamps start ≥ 0 and
// supports vertical track transfer (target row highlighted by the parent;
// returning to the origin row cancels). Resizes snap to 60s, duration never
// drops below 1s. Live preview is local; the change is committed via
// props.onChange on pointerup only.

import { createMemo, createSignal, onCleanup, Show, type JSX } from "solid-js";
import type { TimeElement, TimeFormat, Track } from "../../state/types";
import { formatClockShort, formatDuration } from "../../utils/calendar";
import { BAR_H, BAR_TOP, ROW_H } from "./geometry";
import { MIN_BAR_W } from "./constants";
import { dropTrackId } from "./utils/dropTrackId";
import { setBodyDragCursor, type DragMode } from "./utils/setBodyDragCursor";
import { movePreviewStart } from "./utils/movePreviewStart";
import { resizeLeftPreview } from "./utils/resizeLeftPreview";
import { resizeRightPreview } from "./utils/resizeRightPreview";
import { rowUnderPointer } from "./utils/rowUnderPointer";
import { timeToPx } from "./utils/timeToPx";
import { pxToTime } from "../../utils/pxToTime";
import { Tooltip } from "./tooltip";
import { createHoverTooltip } from "./tooltip/createHoverTooltip";
import styles from "./EventBar.module.scss";

const EDGE_ZONE = 8;
const DRAG_THRESHOLD = 3;
const TOOLTIP_DELAY_MS = 450;
const TITLE_MIN_BAR_W = 64;

type DragState = {
  mode: DragMode;
  startX: number;
  startY: number;
  origStart: number;
  origDur: number;
  /** Chart top edge in client coords, captured at pointerdown. */
  chartTopClient: number;
  moved: boolean;
};

type ApplyMovePreviewArgs = { dragState: DragState; deltaSec: number; clientY: number };

export type EventBarProps = {
  event: TimeElement;
  trackIndex: () => number;
  tracks: () => Track[];
  xForSec: (sec: number) => number;
  pixelsPerHour: () => number;
  /** Chart width — passed through to the tooltip so it can clamp itself. */
  chartWidth: () => number;
  /** Visible window left edge in chart coords — the tooltip clamp origin. */
  viewLeft: () => number;
  nowSec: () => number;
  timeFormat: () => TimeFormat;
  /** While add mode is on, bars ignore the pointer so chart clicks pass through. */
  addMode: () => boolean;
  /** True while any bar is being dragged — suppresses tooltips globally. */
  anyDragActive: () => boolean;
  onSetDragActive: (on: boolean) => void;
  onSetDragTargetRow: (row: number | null) => void;
  onClick: (event: TimeElement) => void;
  onChange: (event: TimeElement) => void;
};

export function EventBar(props: EventBarProps): JSX.Element {
  let barEl: HTMLDivElement | undefined;

  const [drag, setDrag] = createSignal<DragState | null>(null);
  const [previewStart, setPreviewStart] = createSignal<number | null>(null);
  const [previewDur, setPreviewDur] = createSignal<number | null>(null);
  const [targetRow, setTargetRow] = createSignal<number | null>(null);
  const [hoverZone, setHoverZone] = createSignal<DragMode>("move");
  const tip = createHoverTooltip(TOOLTIP_DELAY_MS, () => drag() !== null || props.anyDragActive() || props.addMode());

  const startSec = () => previewStart() ?? props.event.startSec;
  const durSec = () => previewDur() ?? props.event.durSec;
  const leftPx = () => props.xForSec(startSec());
  const widthPx = () => Math.max(timeToPx({ unitWidth: props.pixelsPerHour(), time: durSec() }), MIN_BAR_W);
  const top = () => props.trackIndex() * ROW_H + BAR_TOP;
  const past = createMemo(() => startSec() + durSec() < props.nowSec());
  const showTitle = () => widthPx() > TITLE_MIN_BAR_W;

  const tipRange = () =>
    `${formatClockShort(props.event.startSec, props.timeFormat())} → ${formatClockShort(
      props.event.startSec + props.event.durSec,
      props.timeFormat(),
    )} · ${formatDuration(props.event.durSec)}`;
  const tipAccent = (): JSX.CSSProperties => ({
    "--tip-bg": `var(--ev-${props.event.color}-bg)`,
    "--tip-text": `var(--ev-${props.event.color}-text)`,
  });

  const zoneAt = (clientX: number): DragMode => {
    if (!barEl) return "move";
    const rect = barEl.getBoundingClientRect();
    // Edge zones adapt to narrow bars (≥ a third stays a move zone) so even
    // minimum-width bars remain resizable.
    const edge = Math.min(EDGE_ZONE, rect.width / 3);
    const offset = clientX - rect.left;

    if (offset <= edge) return "resize-l";
    if (rect.width - offset <= edge) return "resize-r";

    return "move";
  };

  const endDrag = (): void => {
    setDrag(null);
    setPreviewStart(null);
    setPreviewDur(null);
    setTargetRow(null);
    props.onSetDragTargetRow(null);
    props.onSetDragActive(false);
    setBodyDragCursor(null);
  };

  const onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0 || !barEl) return;
    event.preventDefault();
    event.stopPropagation();
    tip.hide();
    const rect = barEl.getBoundingClientRect();

    barEl.setPointerCapture(event.pointerId);
    setDrag({
      mode: zoneAt(event.clientX),
      startX: event.clientX,
      startY: event.clientY,
      origStart: props.event.startSec,
      origDur: props.event.durSec,
      chartTopClient: rect.top - (props.trackIndex() * ROW_H + BAR_TOP),
      moved: false,
    });
  };

  const ensureDragStarted = (dragState: DragState, event: PointerEvent): boolean => {
    if (dragState.moved) return true;
    const deltaX = event.clientX - dragState.startX;
    const deltaY = event.clientY - dragState.startY;

    if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return false;
    setDrag({ ...dragState, moved: true });
    props.onSetDragActive(true);
    tip.hide();
    setBodyDragCursor(dragState.mode);

    return true;
  };

  const applyMovePreview = ({ dragState, deltaSec, clientY }: ApplyMovePreviewArgs): void => {
    const row = rowUnderPointer({ clientY, chartTopClient: dragState.chartTopClient, trackCount: props.tracks().length });
    const next = row === props.trackIndex() ? null : row;

    setPreviewStart(movePreviewStart(dragState.origStart, deltaSec));
    setTargetRow(next);
    props.onSetDragTargetRow(next);
  };

  const onPointerMove = (event: PointerEvent): void => {
    const dragState = drag();

    if (dragState === null) {
      setHoverZone(zoneAt(event.clientX)); // cursor feedback only

      return;
    }

    if (!ensureDragStarted(dragState, event)) return;

    const deltaSec = pxToTime({ unitWidth: props.pixelsPerHour(), px: event.clientX - dragState.startX });

    if (dragState.mode === "move") {
      return applyMovePreview({ dragState, deltaSec, clientY: event.clientY });
    }

    if (dragState.mode === "resize-r") {
      setPreviewDur(resizeRightPreview(dragState.origDur, deltaSec));

      return;
    }

    const preview = resizeLeftPreview({ origStart: dragState.origStart, origDur: dragState.origDur, deltaSec });

    setPreviewStart(preview.start);
    setPreviewDur(preview.dur);
  };

  const onPointerUp = (): void => {
    const dragState = drag();

    if (dragState === null) return;
    const newStart = previewStart() ?? props.event.startSec;
    const newDur = previewDur() ?? props.event.durSec;
    const row = targetRow();

    endDrag();
    if (!dragState.moved) {
      props.onClick(props.event);

      return;
    }

    props.onChange({
      ...props.event,
      startSec: newStart,
      durSec: newDur,
      trackId: dropTrackId({ row, tracks: props.tracks(), originTrackId: props.event.trackId }),
    });
  };

  const onPointerCancel = (): void => {
    if (drag() !== null) endDrag();
  };

  onCleanup(() => {
    if (drag() !== null) {
      props.onSetDragTargetRow(null);
      props.onSetDragActive(false);
      setBodyDragCursor(null);
    }
  });

  const cursor = (): string => (hoverZone() === "move" ? "grab" : "ew-resize");

  return (
    <>
      <div
        ref={barEl}
        class={styles.bar}
        classList={{ [styles.barPast]: past() }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onPointerEnter={tip.arm}
        onPointerLeave={() => {
          tip.hide();
          if (drag() === null) setHoverZone("move");
        }}
        style={{
          "left": `${leftPx()}px`,
          "top": `${top()}px`,
          "width": `${widthPx()}px`,
          "height": `${BAR_H}px`,
          "--ev-bg": `var(--ev-${props.event.color}-bg)`,
          "--ev-text": `var(--ev-${props.event.color}-text)`,
          "cursor": cursor(),
          "pointer-events": props.addMode() ? "none" : "auto",
        }}
      >
        <Show when={showTitle()}>
          <span class={styles.title}>{props.event.title}</span>
        </Show>
      </div>
      <Show when={tip.visible()}>
        <Tooltip
          anchorX={leftPx}
          anchorW={widthPx}
          anchorTop={top}
          anchorBottom={() => top() + BAR_H}
          containerW={props.chartWidth}
          containerLeft={props.viewLeft} // TODO: Can we calculate position within relation to its parent (event bar?) if that is so, we do not need props.viewLeft

          placement={() => (props.trackIndex() === 0 ? "below" : "above")}
          style={tipAccent}
        >
          <div class={styles.tipTitle}>{props.event.title}</div>
          <Show when={props.event.description !== ""}>
            <div class={styles.tipDesc}>{props.event.description}</div>
          </Show>
          <div class={styles.tipRange}>{tipRange()}</div>
        </Tooltip>
      </Show>
    </>
  );
}
