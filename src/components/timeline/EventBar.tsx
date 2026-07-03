// One event bar on the timeline (spec §4.3.2, §4.3.4). Shape/typography follow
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

import { createEffect, createMemo, createSignal, onCleanup, Show, type JSX } from "solid-js";
import type { TimeElement, TimeFormat, Track } from "../../state/types";
import { SEC_PER_HOUR, SEC_PER_MIN } from "../../lib/calendar";
import { BAR_H, BAR_TOP, ROW_H } from "./geometry";
import { Tooltip } from "./Tooltip";
import styles from "./EventBar.module.scss";

const MIN_BAR_W = 14;
const EDGE_ZONE = 8;
const DRAG_THRESHOLD = 3;
const TOOLTIP_DELAY_MS = 450;

type DragMode = "move" | "resize-l" | "resize-r";

interface DragState {
  mode: DragMode;
  startX: number;
  startY: number;
  origStart: number;
  origDur: number;
  /** Chart top edge in client coords, captured at pointerdown. */
  chartTopClient: number;
  moved: boolean;
}

export interface EventBarProps {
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
}

const snapMin = (sec: number): number => Math.round(sec / SEC_PER_MIN) * SEC_PER_MIN;

export function EventBar(props: EventBarProps): JSX.Element {
  let barEl: HTMLDivElement | undefined;

  const [drag, setDrag] = createSignal<DragState | null>(null);
  const [previewStart, setPreviewStart] = createSignal<number | null>(null);
  const [previewDur, setPreviewDur] = createSignal<number | null>(null);
  const [targetRow, setTargetRow] = createSignal<number | null>(null);
  const [hoverZone, setHoverZone] = createSignal<DragMode>("move");
  const [tipVisible, setTipVisible] = createSignal(false);
  let tipTimer: number | undefined;

  const startSec = () => previewStart() ?? props.event.startSec;
  const durSec = () => previewDur() ?? props.event.durSec;
  const leftPx = () => props.xOf(startSec());
  const widthPx = () => Math.max((durSec() / SEC_PER_HOUR) * props.pxPerHour(), MIN_BAR_W);
  const top = () => props.trackIndex() * ROW_H + BAR_TOP;
  const past = createMemo(() => startSec() + durSec() < props.nowSec());
  const showTitle = () => widthPx() > 64;

  const zoneAt = (clientX: number): DragMode => {
    if (!barEl) return "move";
    const rect = barEl.getBoundingClientRect();
    // Edge zones adapt to narrow bars (≥ a third stays a move zone) so even
    // minimum-width bars remain resizable per spec §4.3.4.
    const edge = Math.min(EDGE_ZONE, rect.width / 3);
    const offset = clientX - rect.left;
    if (offset <= edge) return "resize-l";
    if (rect.width - offset <= edge) return "resize-r";
    return "move";
  };

  // ---- tooltip (every event: title + time range, plus the description when
  // present — short bars can't show their title, so hover must reveal it;
  // never during a drag) ----

  const hideTip = (): void => {
    if (tipTimer !== undefined) {
      clearTimeout(tipTimer);
      tipTimer = undefined;
    }
    setTipVisible(false);
  };

  const armTip = (): void => {
    if (drag() !== null || props.anyDragActive() || props.addMode()) return;
    if (tipTimer !== undefined) clearTimeout(tipTimer);
    tipTimer = window.setTimeout(() => {
      tipTimer = undefined;
      if (drag() === null && !props.anyDragActive()) setTipVisible(true);
    }, TOOLTIP_DELAY_MS);
  };

  createEffect(() => {
    if (props.anyDragActive()) hideTip();
  });

  // ---- drag ----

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
    hideTip();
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

  const onPointerMove = (event: PointerEvent): void => {
    const dragState = drag();
    if (dragState === null) {
      setHoverZone(zoneAt(event.clientX)); // cursor feedback only
      return;
    }
    const deltaX = event.clientX - dragState.startX;
    const deltaY = event.clientY - dragState.startY;
    if (!dragState.moved) {
      if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) return;
      setDrag({ ...dragState, moved: true });
      props.onSetDragActive(true);
      hideTip();
      document.body.style.cursor = dragState.mode === "move" ? "grabbing" : "ew-resize";
    }
    const deltaSec = (deltaX / props.pxPerHour()) * SEC_PER_HOUR;
    if (dragState.mode === "move") {
      setPreviewStart(Math.max(0, snapMin(dragState.origStart + deltaSec)));
      const count = props.tracks().length;
      const row = Math.floor((event.clientY - dragState.chartTopClient) / ROW_H);
      const clamped = Math.max(0, Math.min(count - 1, row));
      const next = clamped === props.trackIndex() ? null : clamped;
      setTargetRow(next);
      props.onSetDragTargetRow(next);
    } else if (dragState.mode === "resize-r") {
      setPreviewDur(Math.max(1, snapMin(dragState.origDur + deltaSec)));
    } else {
      const endSec = dragState.origStart + dragState.origDur;
      const newStart = Math.min(Math.max(snapMin(dragState.origStart + deltaSec), 0), endSec - 1);
      setPreviewStart(newStart);
      setPreviewDur(endSec - newStart);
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
    if (tipTimer !== undefined) clearTimeout(tipTimer);
  });

  const cursor = (): string => {
    const dragState = drag();
    if (dragState !== null && dragState.moved) return dragState.mode === "move" ? "grabbing" : "ew-resize";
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
        onPointerEnter={armTip}
        onPointerLeave={() => {
          hideTip();
          if (drag() === null) setHoverZone("move");
        }}
        style={{
          left: `${leftPx()}px`,
          top: `${top()}px`,
          width: `${widthPx()}px`,
          height: `${BAR_H}px`,
          "--ev-bg": `var(--ev-${props.event.color}-bg)`,
          "--ev-text": `var(--ev-${props.event.color}-text)`,
          cursor: cursor(),
          "pointer-events": props.addMode() ? "none" : "auto",
        }}
      >
        <Show when={showTitle()}>
          <span class={styles.title}>{props.event.title}</span>
        </Show>
      </div>
      <Show when={tipVisible()}>
        <Tooltip
          event={props.event}
          timeFormat={props.timeFormat}
          barX={leftPx}
          barW={widthPx}
          barTop={top}
          barBottom={() => top() + BAR_H}
          chartW={props.chartW}
          placement={() => (props.trackIndex() === 0 ? "below" : "above")}
        />
      </Show>
    </>
  );
}
