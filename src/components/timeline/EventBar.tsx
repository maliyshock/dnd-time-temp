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
import { HOUR } from "../../constants/time";
import { formatClockShort, formatDuration } from "../../utils/calendar";
import { BAR_H, BAR_TOP, ROW_H } from "./geometry";
import { movePreviewStart } from "./utils/movePreviewStart";
import { resizeLeftPreview } from "./utils/resizeLeftPreview";
import { resizeRightPreview } from "./utils/resizeRightPreview";
import { rowUnderPointer } from "./utils/rowUnderPointer";
import { Tooltip } from "./tooltip";
import { createHoverTooltip } from "./tooltip/createHoverTooltip";
import styles from "./EventBar.module.scss";

const MIN_BAR_W = 14;
const EDGE_ZONE = 8;
const DRAG_THRESHOLD = 3;
const TOOLTIP_DELAY_MS = 450;

type DragMode = "move" | "resize-l" | "resize-r";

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

export type EventBarProps = {
  event: TimeElement;
  trackIndex: () => number;
  tracks: () => Track[];
  xOf: (sec: number) => number;
  pxPerHour: () => number;
  /** Chart width — passed through to the tooltip so it can clamp itself. */
  chartW: () => number;
  nowSec: () => number;
  timeFormat: () => TimeFormat;
  /** While add mode is on, bars ignore the pointer so chart clicks pass through. */
  addMode: () => boolean;
  /** True while any bar is being dragged — suppresses tooltips globally. */
  anyDragActive: () => boolean;
  onSetDragActive: (on: boolean) => void;
  onSetDragTargetRow: (row: number | null) => void;
  onClick: (id: string) => void;
  onChange: (event: TimeElement) => void;
};

const activeDragCursor = (mode: DragMode): string => (mode === "move" ? "grabbing" : "ew-resize");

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
  const leftPx = () => props.xOf(startSec());
  const widthPx = () => Math.max((durSec() / HOUR) * props.pxPerHour(), MIN_BAR_W);
  const top = () => props.trackIndex() * ROW_H + BAR_TOP;
  const past = createMemo(() => startSec() + durSec() < props.nowSec());
  const showTitle = () => widthPx() > 64;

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
    document.body.style.cursor = "";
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
    document.body.style.cursor = activeDragCursor(dragState.mode);

    return true;
  };

  const applyMovePreview = (dragState: DragState, deltaSec: number, clientY: number): void => {
    const row = rowUnderPointer(clientY, dragState.chartTopClient, props.tracks().length);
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

    const deltaSec = ((event.clientX - dragState.startX) / props.pxPerHour()) * HOUR;

    if (dragState.mode === "move") {
      applyMovePreview(dragState, deltaSec, event.clientY);
    } else if (dragState.mode === "resize-r") {
      setPreviewDur(resizeRightPreview(dragState.origDur, deltaSec));
    } else {
      const preview = resizeLeftPreview(dragState.origStart, dragState.origDur, deltaSec);

      setPreviewStart(preview.start);
      setPreviewDur(preview.dur);
    }
  };

  const onPointerUp = (): void => {
    const dragState = drag();

    if (dragState === null) return;
    const newStart = previewStart() ?? props.event.startSec;
    const newDur = previewDur() ?? props.event.durSec;
    const row = targetRow();

    endDrag();
    if (!dragState.moved) {
      props.onClick(props.event.id);

      return;
    }

    const tracks = props.tracks();
    const trackId = row !== null && tracks[row] !== undefined ? tracks[row].id : props.event.trackId;

    props.onChange({ ...props.event, startSec: newStart, durSec: newDur, trackId });
  };

  const onPointerCancel = (): void => {
    if (drag() !== null) endDrag();
  };

  onCleanup(() => {
    if (drag() !== null) {
      props.onSetDragTargetRow(null);
      props.onSetDragActive(false);
      document.body.style.cursor = "";
    }
  });

  const cursor = (): string => {
    const dragState = drag();

    if (dragState !== null && dragState.moved) return activeDragCursor(dragState.mode);

    return hoverZone() === "move" ? "grab" : "ew-resize";
  };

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
          containerW={props.chartW}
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
