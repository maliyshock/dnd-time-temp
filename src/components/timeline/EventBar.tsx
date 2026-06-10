// One event bar on the timeline (spec §4.3.2, §4.3.4; styling per
// design/project/mock-shared.jsx:441-465 and design-spec §4).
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
import { swatchOf } from "../../styles/tokens";
import { Tooltip } from "./Tooltip";

const ROW_H = 70;
const BAR_H = 36;
const BAR_TOP = 17;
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
  nowSec: () => number;
  timeFormat: () => TimeFormat;
  /** While add mode is on, bars ignore the pointer so chart clicks pass through. */
  addMode: () => boolean;
  /** True while any bar is being dragged — suppresses tooltips globally. */
  anyDragActive: () => boolean;
  onSetDragActive: (on: boolean) => void;
  onSetDragTargetRow: (row: number | null) => void;
  onClick: (id: string) => void;
  onChange: (e: TimeElement) => void;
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
  const x = () => props.xOf(startSec());
  const w = () => Math.max((durSec() / SEC_PER_HOUR) * props.pxPerHour(), MIN_BAR_W);
  const top = () => props.trackIndex() * ROW_H + BAR_TOP;
  const past = createMemo(() => startSec() + durSec() < props.nowSec());
  const sw = createMemo(() => swatchOf(props.event.color));
  const showTitle = () => w() > 64;

  const zoneAt = (clientX: number): DragMode => {
    if (!barEl) return "move";
    const r = barEl.getBoundingClientRect();
    // Edge zones adapt to narrow bars (≥ a third stays a move zone) so even
    // minimum-width bars remain resizable per spec §4.3.4.
    const edge = Math.min(EDGE_ZONE, r.width / 3);
    const off = clientX - r.left;
    if (off <= edge) return "resize-l";
    if (r.width - off <= edge) return "resize-r";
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

  const onPointerDown = (e: PointerEvent): void => {
    if (e.button !== 0 || !barEl) return;
    e.preventDefault();
    e.stopPropagation();
    hideTip();
    const r = barEl.getBoundingClientRect();
    barEl.setPointerCapture(e.pointerId);
    setDrag({
      mode: zoneAt(e.clientX),
      startX: e.clientX,
      startY: e.clientY,
      origStart: props.event.startSec,
      origDur: props.event.durSec,
      chartTopClient: r.top - (props.trackIndex() * ROW_H + BAR_TOP),
      moved: false,
    });
  };

  const onPointerMove = (e: PointerEvent): void => {
    const d = drag();
    if (d === null) {
      setHoverZone(zoneAt(e.clientX)); // cursor feedback only
      return;
    }
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      setDrag({ ...d, moved: true });
      props.onSetDragActive(true);
      hideTip();
      document.body.style.cursor = d.mode === "move" ? "grabbing" : "ew-resize";
    }
    const dSec = (dx / props.pxPerHour()) * SEC_PER_HOUR;
    if (d.mode === "move") {
      setPreviewStart(Math.max(0, snapMin(d.origStart + dSec)));
      const count = props.tracks().length;
      const row = Math.floor((e.clientY - d.chartTopClient) / ROW_H);
      const clamped = Math.max(0, Math.min(count - 1, row));
      const next = clamped === props.trackIndex() ? null : clamped;
      setTargetRow(next);
      props.onSetDragTargetRow(next);
    } else if (d.mode === "resize-r") {
      setPreviewDur(Math.max(1, snapMin(d.origDur + dSec)));
    } else {
      const end = d.origStart + d.origDur;
      const ns = Math.min(Math.max(snapMin(d.origStart + dSec), 0), end - 1);
      setPreviewStart(ns);
      setPreviewDur(end - ns);
    }
  };

  const onPointerUp = (): void => {
    const d = drag();
    if (d === null) return;
    const ns = previewStart() ?? props.event.startSec;
    const nd = previewDur() ?? props.event.durSec;
    const row = targetRow();
    endDrag();
    if (!d.moved) {
      props.onClick(props.event.id);
      return;
    }
    const tracks = props.tracks();
    const trackId = row !== null && tracks[row] !== undefined ? tracks[row].id : props.event.trackId;
    props.onChange({ ...props.event, startSec: ns, durSec: nd, trackId });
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
    const d = drag();
    if (d !== null && d.moved) return d.mode === "move" ? "grabbing" : "ew-resize";
    return hoverZone() === "move" ? "grab" : "ew-resize";
  };

  return (
    <>
      <div
        ref={barEl}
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
          position: "absolute",
          left: `${x()}px`,
          top: `${top()}px`,
          width: `${w()}px`,
          height: `${BAR_H}px`,
          "box-sizing": "border-box",
          "border-radius": "999px",
          background: sw().bg,
          "box-shadow": past() ? "none" : "0 2px 0 rgba(40,110,160,0.18)",
          opacity: past() ? "0.45" : "1",
          filter: past() ? "saturate(0.5)" : "none",
          display: "flex",
          "align-items": "center",
          padding: showTitle() ? "0 10px" : "0",
          overflow: "hidden",
          cursor: cursor(),
          "user-select": "none",
          "touch-action": "none",
          "pointer-events": props.addMode() ? "none" : "auto",
          "z-index": "1",
        }}
      >
        <Show when={showTitle()}>
          <span
            style={{
              "font-size": "12px",
              "font-weight": "600",
              color: sw().text,
              "white-space": "nowrap",
              overflow: "hidden",
              "text-overflow": "ellipsis",
            }}
          >
            {props.event.title}
          </span>
        </Show>
      </div>
      <Show when={tipVisible()}>
        <Tooltip
          event={props.event}
          timeFormat={props.timeFormat}
          x={() => x() + 16}
          y={() => (props.trackIndex() === 0 ? top() + BAR_H : top())}
          placement={() => (props.trackIndex() === 0 ? "below" : "above")}
        />
      </Show>
    </>
  );
}
