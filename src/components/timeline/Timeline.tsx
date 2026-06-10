// Timeline panel (spec §4.3; geometry/styling per design-spec §4,
// design/project/mock-shared.jsx:331-494 TimelineMock and
// design/project/final-scenes.jsx:97-161 AddModeCrop/EdgeIndicatorCrop).
//
// Viewport-relative rendering: `viewStartSec` is the game-time at the chart's
// left edge (clamped ≥ 0); the scale is fixed at 24 visible hours
// (pxPerHour = chartW / 24). Wheel pans (deltaX + deltaY), the grid scrolls
// via background-position-x, day/hour labels and event bars are placed with
// xOf(). The now-cursor spans ruler + chart; when it leaves the viewport an
// edge pill appears and clicking it animates the view to center on "now"
// (§4.3.5/§4.3.6). Add mode (§4.3.3): a 5-min-snapped dashed ghost follows the
// pointer, the hovered row is highlighted, click → onAddAt, Esc cancels.

import {
  createEffect,
  createMemo,
  createSignal,
  For,
  Index,
  onCleanup,
  onMount,
  Show,
  type JSX,
} from "solid-js";
import type { TimeElement, TimeFormat, Track, TrackLabelMode } from "../../state/types";
import {
  SEC_PER_DAY,
  SEC_PER_HOUR,
  formatClock,
  formatClockShort,
  formatDateLong,
  formatDateShort,
} from "../../lib/calendar";
import { FP } from "../../styles/tokens";
import { Icon } from "../ui/icons";
import { EventBar } from "./EventBar";

const PANEL_H = 470;
const PAD_X = 24;
const RAIL_H = 26;
const RULER_H = 30;
const ROW_H = 70;
const MIN_BAR_W = 14;
/** Label column width per track-label mode (design-spec §4). */
const LABEL_W: Record<TrackLabelMode, number> = { full: 184, icon: 64, hidden: 24 };
/** The pinned current-day label gets pushed left when the next boundary is this close. */
const STICKY_PUSH = 240;
const CENTER_MS = 250;
const CULL_PAD = 200;
const ROW_BORDER = "rgba(110,165,200,0.22)";
const GRID_MINOR = "rgba(110,165,200,0.10)";
const GHOST_DASH = "#E8A93C";

export interface TimelineProps {
  nowSec: () => number; // reactive current game time
  tracks: () => Track[];
  events: () => TimeElement[];
  timeFormat: () => TimeFormat;
  trackLabelMode: () => TrackLabelMode; // "full" | "icon" | "hidden"
  cursorShowsDate: () => boolean;
  onToggleCursorDate: () => void;
  addMode: () => boolean;
  onSetAddMode: (on: boolean) => void;
  onEventClick: (id: string) => void; // click without drag → edit dialog
  onEventChange: (e: TimeElement) => void; // commit after drag move/resize/track transfer
  onAddAt: (trackId: string, startSec: number) => void; // add-mode placement click
  onTrackClick: (id: string) => void; // click on a track label → edit dialog
  onAddTrack: () => void; // "+" under the track labels → create dialog
}

const railLabelStyle: JSX.CSSProperties = {
  position: "absolute",
  top: "2px",
  "font-size": "12px",
  "font-weight": "600",
  color: FP.sub,
  "letter-spacing": "0.6px",
  "text-transform": "uppercase",
  "white-space": "nowrap",
};

export function Timeline(props: TimelineProps): JSX.Element {
  let panelEl: HTMLDivElement | undefined;
  let scrollEl: HTMLDivElement | undefined;

  const [panelW, setPanelW] = createSignal(1440);
  const [viewStartSec, setViewStartSec] = createSignal(
    Math.max(0, props.nowSec() - 12 * SEC_PER_HOUR),
  );
  // Add-mode pointer state.
  const [ghostSec, setGhostSec] = createSignal<number | null>(null);
  const [hoverRow, setHoverRow] = createSignal<number | null>(null);
  // Drag state mirrored from EventBars (row highlight + global tooltip lock).
  const [dragRow, setDragRow] = createSignal<number | null>(null);
  const [dragActive, setDragActive] = createSignal(false);

  // ---- geometry ----

  const labelW = () => LABEL_W[props.trackLabelMode()];
  const chartW = () => Math.max(1, panelW() - PAD_X * 2 - labelW());
  const pxPerHour = () => chartW() / 24;
  const chartH = () => props.tracks().length * ROW_H;
  const xOf = (sec: number): number => ((sec - viewStartSec()) / SEC_PER_HOUR) * pxPerHour();
  const secOfX = (x: number): number => viewStartSec() + (x / pxPerHour()) * SEC_PER_HOUR;
  const viewEndSec = () => secOfX(chartW());

  // ---- centering animation (§4.3.5 "центрировать") ----

  let centerRaf = 0;
  const cancelCenter = (): void => {
    if (centerRaf !== 0) {
      cancelAnimationFrame(centerRaf);
      centerRaf = 0;
    }
  };
  const centerOnNow = (): void => {
    cancelCenter();
    const from = viewStartSec();
    const t0 = performance.now();
    const step = (t: number): void => {
      const k = Math.min(1, (t - t0) / CENTER_MS);
      const ease = 1 - Math.pow(1 - k, 3);
      const target = Math.max(0, props.nowSec() - (chartW() / 2 / pxPerHour()) * SEC_PER_HOUR);
      setViewStartSec(Math.max(0, from + (target - from) * ease));
      centerRaf = k < 1 ? requestAnimationFrame(step) : 0;
    };
    centerRaf = requestAnimationFrame(step);
  };
  onCleanup(cancelCenter);

  // Discrete time jumps (date picker apply, big steps, background catch-up)
  // that land the cursor outside the visible window re-center the view —
  // otherwise "selecting a day in the calendar" appears to do nothing.
  let prevNow = props.nowSec();
  createEffect(() => {
    const now = props.nowSec();
    const jump = Math.abs(now - prevNow);
    prevNow = now;
    if (jump < 60) return; // continuous ticking, not a jump
    if (now >= viewStartSec() && now <= viewEndSec()) return;
    centerOnNow();
  });

  // ---- panel measurement + wheel pan (passive: false) ----

  onMount(() => {
    const el = panelEl;
    if (el === undefined) return;
    setPanelW(el.offsetWidth);
    const ro = new ResizeObserver(() => setPanelW(el.offsetWidth));
    ro.observe(el);
    onCleanup(() => ro.disconnect());

    const onWheel = (e: WheelEvent): void => {
      e.preventDefault();
      cancelCenter();
      const dSec = ((e.deltaX + e.deltaY) / pxPerHour()) * SEC_PER_HOUR;
      setViewStartSec((v) => Math.max(0, v + dSec));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    onCleanup(() => el.removeEventListener("wheel", onWheel));
  });

  // ---- add mode: Esc cancels; ghost cleared when the mode goes off ----

  createEffect(() => {
    if (!props.addMode()) {
      setGhostSec(null);
      setHoverRow(null);
      return;
    }
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === "Escape") props.onSetAddMode(false);
    };
    window.addEventListener("keydown", onKey);
    onCleanup(() => window.removeEventListener("keydown", onKey));
  });

  const onAreaPointerMove = (e: PointerEvent): void => {
    if (!props.addMode() || scrollEl === undefined) return;
    const r = scrollEl.getBoundingClientRect();
    const sec = secOfX(e.clientX - r.left);
    setGhostSec(Math.max(0, Math.round(sec / 300) * 300)); // snap to 5 min
    const y = e.clientY - r.top - RULER_H;
    const row = Math.floor(y / ROW_H);
    setHoverRow(y >= 0 && row >= 0 && row < props.tracks().length ? row : null);
  };

  const onAreaPointerLeave = (): void => {
    if (props.addMode()) {
      setGhostSec(null);
      setHoverRow(null);
    }
  };

  const onAreaClick = (): void => {
    if (!props.addMode()) return;
    const row = hoverRow();
    const sec = ghostSec();
    if (row === null || sec === null) return;
    const track = props.tracks()[row];
    if (track !== undefined) props.onAddAt(track.id, sec);
  };

  // ---- derived render data ----

  const currentDayStart = () => Math.floor(viewStartSec() / SEC_PER_DAY) * SEC_PER_DAY;
  /** Day boundaries strictly inside the viewport (the dim "next day" labels). */
  const dayBoundaries = createMemo<number[]>(() => {
    const out: number[] = [];
    const first = Math.floor(viewStartSec() / SEC_PER_DAY) + 1;
    const last = Math.floor(viewEndSec() / SEC_PER_DAY);
    for (let k = first; k <= last; k++) out.push(k * SEC_PER_DAY);
    return out;
  });
  /** Pinned label sits at 0, pushed left by the approaching next boundary. */
  const pinnedLeft = () => Math.min(0, xOf(currentDayStart() + SEC_PER_DAY) - STICKY_PUSH);

  const rulerHours = createMemo<{ x: number; text: string }[]>(() => {
    const out: { x: number; text: string }[] = [];
    const first = Math.max(0, Math.floor(viewStartSec() / SEC_PER_HOUR));
    const last = Math.ceil(viewEndSec() / SEC_PER_HOUR);
    for (let h = first; h <= last; h++) {
      if (h % 2 !== 0) continue;
      out.push({ x: xOf(h * SEC_PER_HOUR), text: String(h % 24).padStart(2, "0") });
    }
    return out;
  });

  const gridBg = () =>
    [
      `repeating-linear-gradient(to right, ${FP.line} 0 1px, transparent 1px ${pxPerHour()}px)`,
      `repeating-linear-gradient(to right, ${GRID_MINOR} 0 1px, transparent 1px ${pxPerHour() / 12}px)`,
    ].join(", ");
  const gridOffset = () => -((viewStartSec() % SEC_PER_HOUR) / SEC_PER_HOUR) * pxPerHour();

  const cursorX = () => xOf(props.nowSec());
  const pastW = () => Math.min(cursorX(), chartW());
  const chipText = () =>
    formatClock(props.nowSec(), props.timeFormat()) +
    (props.cursorShowsDate() ? ` · ${formatDateShort(props.nowSec())}` : "");

  const trackIndexOf = createMemo<Map<string, number>>(() => {
    const m = new Map<string, number>();
    props.tracks().forEach((t, i) => m.set(t.id, i));
    return m;
  });

  /** Highlighted row: add-mode hover or an in-flight drag transfer target. */
  const washRow = () => (props.addMode() ? hoverRow() : dragRow());

  const edgePillStyle = (): JSX.CSSProperties => ({
    position: "absolute",
    top: `${RULER_H + chartH() / 2}px`,
    transform: "translateY(-50%)",
    display: "inline-flex",
    "align-items": "center",
    gap: "7px",
    background: FP.coral,
    color: "#FFFFFF",
    border: "none",
    "border-radius": "999px",
    padding: "6px 13px",
    "font-size": "12px",
    "font-weight": "700",
    "font-family": FP.font,
    "box-shadow": FP.shadow,
    "white-space": "nowrap",
    cursor: "pointer",
    "z-index": "4",
  });

  return (
    <div
      ref={panelEl}
      style={{
        position: "relative",
        height: `${PANEL_H}px`,
        "box-sizing": "border-box",
        background: FP.panel,
        "border-top": `4px solid ${FP.yellow}`,
        padding: `16px ${PAD_X}px 0`,
        "font-family": FP.font,
      }}
    >
      {/* ---- date rail ---- */}
      <div style={{ "margin-left": `${labelW()}px`, height: `${RAIL_H}px`, position: "relative" }}>
        <div style={{ position: "absolute", inset: "0", overflow: "hidden" }}>
          <div style={{ ...railLabelStyle, left: `${pinnedLeft()}px` }}>
            {formatDateLong(currentDayStart())}
          </div>
          <For each={dayBoundaries()}>
            {(sec) => (
              <div style={{ ...railLabelStyle, left: `${xOf(sec)}px`, opacity: "0.6" }}>
                {formatDateLong(sec)}
              </div>
            )}
          </For>
        </div>
        <Show when={props.addMode()}>
          <div
            style={{
              position: "absolute",
              right: "118px",
              top: "4px",
              "font-size": "11px",
              "font-weight": "700",
              color: FP.sub,
              "letter-spacing": "0.6px",
              "text-transform": "uppercase",
              "white-space": "nowrap",
            }}
          >
            add mode on — esc to cancel
          </div>
        </Show>
        <button
          type="button"
          onClick={() => props.onSetAddMode(!props.addMode())}
          style={{
            position: "absolute",
            right: "0",
            top: "-6px",
            display: "inline-flex",
            "align-items": "center",
            gap: "6px",
            padding: "6px 14px",
            border: "none",
            "border-radius": "999px",
            background: FP.yellow,
            color: FP.yellowInk,
            "font-size": "12.5px",
            "font-weight": "700",
            "font-family": FP.font,
            "box-shadow": FP.shadow,
            "white-space": "nowrap",
            cursor: "pointer",
            "z-index": "2",
          }}
        >
          <span style={{ "font-size": "14px", "line-height": "1" }}>+</span>
          <span>Add event</span>
        </button>
      </div>

      {/* ---- labels column + scroll area (ruler & chart share the clip box) ---- */}
      <div style={{ display: "flex", position: "relative" }}>
        <div
          style={{
            width: `${labelW()}px`,
            "flex-shrink": "0",
            "box-sizing": "border-box",
            "padding-top": `${RULER_H}px`,
          }}
        >
          <For each={props.tracks()}>
            {(tr) => (
              <div
                onClick={() => {
                  if (props.trackLabelMode() !== "hidden") props.onTrackClick(tr.id);
                }}
                title={props.trackLabelMode() !== "hidden" ? "Edit track" : undefined}
                style={{
                  height: `${ROW_H}px`,
                  "box-sizing": "border-box",
                  display: "flex",
                  "align-items": "center",
                  "justify-content": props.trackLabelMode() === "icon" ? "center" : "flex-start",
                  gap: "10px",
                  "padding-right": props.trackLabelMode() === "full" ? "16px" : "0",
                  "border-top": `1px solid ${ROW_BORDER}`,
                  cursor: props.trackLabelMode() !== "hidden" ? "pointer" : "default",
                  "border-radius": "10px",
                  transition: "background 0.15s ease",
                }}
                onMouseEnter={(e) => {
                  if (props.trackLabelMode() !== "hidden")
                    e.currentTarget.style.background = "rgba(110,165,200,0.08)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                }}
              >
                <Show when={props.trackLabelMode() !== "hidden"}>
                  <div
                    style={{
                      width: "28px",
                      height: "28px",
                      "border-radius": "10px",
                      "flex-shrink": "0",
                      background: FP.chip,
                      display: "flex",
                      "align-items": "center",
                      "justify-content": "center",
                    }}
                  >
                    <Show when={tr.icon !== null}>
                      <Icon kind={tr.icon!} color={FP.primary} size={15} />
                    </Show>
                  </div>
                </Show>
                <Show when={props.trackLabelMode() === "full"}>
                  <div
                    style={{
                      "font-size": "13px",
                      "font-weight": "600",
                      color: FP.ink,
                      "line-height": "1.25",
                      flex: "1",
                      overflow: "hidden",
                    }}
                  >
                    {tr.name}
                  </div>
                </Show>
              </div>
            )}
          </For>
          {/* add-track (approved scope addition; small + under the labels) */}
          <div
            style={{
              height: "34px",
              display: "flex",
              "align-items": "center",
              "justify-content": props.trackLabelMode() === "full" ? "flex-start" : "center",
              "border-top": `1px solid ${ROW_BORDER}`,
            }}
          >
            <button
              type="button"
              title="Add a track"
              onClick={() => props.onAddTrack()}
              style={{
                display: "inline-flex",
                "align-items": "center",
                gap: "6px",
                padding: "3px 10px",
                "border-radius": "999px",
                color: FP.sub,
                "font-family": FP.font,
                "font-size": "11.5px",
                "font-weight": "700",
                background: "transparent",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = FP.chip;
                e.currentTarget.style.color = FP.primaryDeep;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
                e.currentTarget.style.color = FP.sub;
              }}
            >
              <span style={{ "font-size": "14px", "line-height": "1" }}>+</span>
              <Show when={props.trackLabelMode() === "full"}>
                <span>Add track</span>
              </Show>
            </button>
          </div>
        </div>

        <div
          ref={scrollEl}
          onPointerMove={onAreaPointerMove}
          onPointerLeave={onAreaPointerLeave}
          onClick={onAreaClick}
          style={{
            position: "relative",
            width: `${chartW()}px`,
            height: `${RULER_H + chartH()}px`,
            overflow: "hidden",
          }}
        >
          {/* hour ruler */}
          <div
            style={{
              position: "absolute",
              left: "0",
              top: "0",
              width: "100%",
              height: `${RULER_H}px`,
            }}
          >
            <Index each={rulerHours()}>
              {(item) => (
                <div
                  style={{
                    position: "absolute",
                    left: `${item().x}px`,
                    top: "4px",
                    transform: "translateX(-50%)",
                    "font-size": "11px",
                    color: FP.sub,
                    "font-variant-numeric": "tabular-nums",
                  }}
                >
                  {item().text}
                </div>
              )}
            </Index>
            <div
              style={{
                position: "absolute",
                left: "0",
                right: "0",
                bottom: "0",
                height: "8px",
                "background-image": `repeating-linear-gradient(to right, ${FP.line} 0 1px, transparent 1px ${pxPerHour()}px)`,
                "background-position-x": `${gridOffset()}px`,
              }}
            />
          </div>

          {/* chart */}
          <div
            style={{
              position: "absolute",
              left: "0",
              top: `${RULER_H}px`,
              width: "100%",
              height: `${chartH()}px`,
              "background-image": gridBg(),
              "background-position-x": `${gridOffset()}px`,
            }}
          >
            <Index each={props.tracks()}>
              {(_, i) => (
                <div
                  style={{
                    position: "absolute",
                    left: "0",
                    right: "0",
                    top: `${i * ROW_H}px`,
                    height: "1px",
                    background: ROW_BORDER,
                  }}
                />
              )}
            </Index>

            {/* past wash up to the cursor (§4.3.6) */}
            <Show when={pastW() > 0}>
              <div
                style={{
                  position: "absolute",
                  left: "0",
                  top: "0",
                  bottom: "0",
                  width: `${pastW()}px`,
                  background: "rgba(140,180,205,0.08)",
                  "pointer-events": "none",
                }}
              />
            </Show>

            {/* event bars (culled outside viewport ± CULL_PAD) */}
            <For each={props.events()}>
              {(ev) => {
                const idx = () => trackIndexOf().get(ev.trackId) ?? 0;
                const visible = createMemo(() => {
                  const x = xOf(ev.startSec);
                  const w = Math.max((ev.durSec / SEC_PER_HOUR) * pxPerHour(), MIN_BAR_W);
                  return x < chartW() + CULL_PAD && x + w > -CULL_PAD;
                });
                return (
                  <Show when={visible()}>
                    <EventBar
                      event={ev}
                      trackIndex={idx}
                      tracks={props.tracks}
                      xOf={xOf}
                      pxPerHour={pxPerHour}
                      nowSec={props.nowSec}
                      timeFormat={props.timeFormat}
                      addMode={props.addMode}
                      anyDragActive={dragActive}
                      onSetDragActive={setDragActive}
                      onSetDragTargetRow={setDragRow}
                      onClick={props.onEventClick}
                      onChange={props.onEventChange}
                    />
                  </Show>
                );
              }}
            </For>

            {/* highlighted row: add-mode hover / drag transfer target */}
            <Show when={washRow() !== null}>
              <div
                style={{
                  position: "absolute",
                  left: "0",
                  right: "0",
                  top: `${(washRow() ?? 0) * ROW_H}px`,
                  height: `${ROW_H}px`,
                  background: "rgba(255,214,107,0.14)",
                  "box-shadow": "inset 0 0 0 1.5px rgba(255,193,40,0.55)",
                  "pointer-events": "none",
                  "z-index": "2",
                }}
              />
            </Show>
          </div>

          {/* now-cursor spanning ruler + chart (§4.3.5) */}
          <Show when={cursorX() >= 0 && cursorX() <= chartW()}>
            <div
              style={{
                position: "absolute",
                left: `${cursorX()}px`,
                top: "0",
                bottom: "0",
                width: "2px",
                background: FP.coral,
                "z-index": "3",
                "pointer-events": "none",
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  props.onToggleCursorDate();
                }}
                style={{
                  position: "absolute",
                  top: "2px",
                  left: "6px",
                  "white-space": "nowrap",
                  "font-size": "11.5px",
                  "font-weight": "700",
                  "font-family": FP.font,
                  "font-variant-numeric": "tabular-nums",
                  background: FP.coral,
                  color: "#FFFFFF",
                  border: "none",
                  padding: "3px 8px",
                  "border-radius": "999px",
                  cursor: "pointer",
                  "pointer-events": "auto",
                }}
              >
                {chipText()}
              </button>
            </div>
          </Show>

          {/* edge indicators when "now" is off-screen (§4.3.6) */}
          <Show when={cursorX() < 0}>
            <div
              style={{
                position: "absolute",
                left: "0",
                top: `${RULER_H}px`,
                height: `${chartH()}px`,
                width: "56px",
                background: "linear-gradient(90deg, rgba(255,138,112,0.18), transparent)",
                "pointer-events": "none",
              }}
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                centerOnNow();
              }}
              style={{ ...edgePillStyle(), left: "10px" }}
            >
              <Icon kind="chev-l" color="#FFFFFF" size={11} />
              <span>now · {formatClockShort(props.nowSec(), props.timeFormat())}</span>
            </button>
          </Show>
          <Show when={cursorX() > chartW()}>
            <div
              style={{
                position: "absolute",
                right: "0",
                top: `${RULER_H}px`,
                height: `${chartH()}px`,
                width: "56px",
                background: "linear-gradient(270deg, rgba(255,138,112,0.18), transparent)",
                "pointer-events": "none",
              }}
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                centerOnNow();
              }}
              style={{ ...edgePillStyle(), right: "10px" }}
            >
              <span>now · {formatClockShort(props.nowSec(), props.timeFormat())}</span>
              <Icon kind="chev-r" color="#FFFFFF" size={11} />
            </button>
          </Show>

          {/* add-mode ghost cursor (§4.3.3) */}
          <Show when={props.addMode() && ghostSec() !== null}>
            <div
              style={{
                position: "absolute",
                left: `${xOf(ghostSec() ?? 0) - 1}px`,
                top: "0",
                bottom: "0",
                width: "0",
                "border-left": `2px dashed ${GHOST_DASH}`,
                "pointer-events": "none",
                "z-index": "5",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: "96px",
                  left: "10px",
                  "white-space": "nowrap",
                  background: FP.yellow,
                  color: FP.yellowInk,
                  "border-radius": "999px",
                  padding: "4px 11px",
                  "font-size": "11.5px",
                  "font-weight": "700",
                  "font-family": FP.font,
                  "box-shadow": FP.shadow,
                }}
              >
                click to place · {formatClockShort(ghostSec() ?? 0, props.timeFormat())}
              </div>
            </div>
          </Show>
        </div>
      </div>
    </div>
  );
}
