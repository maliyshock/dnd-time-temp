// Timeline panel (spec §4.3; geometry/styling per design-spec §4,
// design/project/mock-shared.jsx:331-494 TimelineMock and
// design/project/final-scenes.jsx:97-161 AddModeCrop/EdgeIndicatorCrop).
//
// Viewport-relative rendering: `viewStartSec` is the game-time at the chart's
// left edge (clamped ≥ 0); the scale is fixed at 24 visible hours
// (pxPerHour = chartW / 24). Wheel pans (deltaX + deltaY); day/hour labels,
// day-boundary dividers and event bars are placed with xOf(). Header bands stack
// ruler → date rail → chart. The now-cursor spans them; when it leaves the viewport an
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
  formatClockShort,
  formatDateLong,
  formatDateMedium,
} from "../../lib/calendar";
import { FP } from "../../styles/tokens";
import { Icon, type IconKind } from "../ui/icons";
import { EventBar } from "./EventBar";
import { ROW_H } from "./geometry";
import styles from "./Timeline.module.scss";

// Toolbar label-mode toggles, in time-tracker header order (EyeClosed →
// EllipsisVertical → List).
const LABEL_MODE_TOGGLES: { mode: TrackLabelMode; icon: IconKind; label: string }[] = [
  { mode: "hidden", icon: "eye-off", label: "Hide labels" },
  { mode: "icon", icon: "ellipsis-v", label: "Auto labels" },
  { mode: "full", icon: "list", label: "Show labels" },
];

// Concave quarter-circle that fills the notch between a rounded toolbar tab and
// the flat frosted body, so the tab reads as chrome attached to the panel.
function RoundCorner(props: { flip?: boolean }): JSX.Element {
  return (
    <span class={styles.corner} classList={{ [styles.cornerFlip]: props.flip }} aria-hidden="true">
      <svg viewBox="0 0 25 25" fill="none">
        <path fill="currentColor" d="M25 25H0c13.807 0 25-11.193 25-25v25Z" />
      </svg>
    </span>
  );
}

function Toolbar(props: { children: JSX.Element }): JSX.Element {
  return (
    <div class={styles.toolbarWrap}>
      <RoundCorner />
      <div class={styles.toolbar} role="toolbar">
        {props.children}
      </div>
      <RoundCorner flip />
    </div>
  );
}

const PAD_X = 24;
/** time-tracker .cursor-holder height (spacing×6). */
const RAIL_H = 24;
const RULER_H = 30;
const MIN_BAR_W = 14;
/** Fixed hour width — time-tracker DEFAULT_SCALE_SPLIT_COUNT (12) × DEFAULT_DELIMETER_SIZE (20). */
const HOUR_W = 240;
/** Label column width per mode — time-tracker trackLabelModeVariants (max-w-64/14/0). */
const LABEL_W: Record<TrackLabelMode, number> = { full: 256, icon: 56, hidden: 0 };
/** The pinned current-day label gets pushed left when the next boundary is this close. */
const STICKY_PUSH = 240;
const CENTER_MS = 250;
const CULL_PAD = 200;
const GHOST_DASH = "#E8A93C";
/** Hour subdivisions in the ruler (time-tracker DEFAULT_SCALE_SPLIT_COUNT: 12 = 5 min). */
const RULER_SPLIT = 12;
/** Nudge each hour cell slightly left so the value reads centered on its tick. */
const RULER_SHIFT = 4;
/** Tick slots between the hour value (slot 0) and the next hour (trailing slot). */
const RULER_TICK_SLOTS = Array.from({ length: RULER_SPLIT - 1 }, (_, index) => index + 1);

export interface TimelineProps {
  nowSec: () => number; // reactive current game time
  tracks: () => Track[];
  events: () => TimeElement[];
  timeFormat: () => TimeFormat;
  trackLabelMode: () => TrackLabelMode; // "full" | "icon" | "hidden"
  onSetTrackLabelMode: (mode: TrackLabelMode) => void; // toolbar label-mode switch
  cursorShowsDate: () => boolean;
  onToggleCursorDate: () => void;
  addMode: () => boolean;
  onSetAddMode: (on: boolean) => void;
  onEventClick: (id: string) => void; // click without drag → edit dialog
  onEventChange: (event: TimeElement) => void; // commit after drag move/resize/track transfer
  onAddAt: (trackId: string, startSec: number) => void; // add-mode placement click
  onTrackClick: (id: string) => void; // click on a track label → edit dialog
  onAddTrack: () => void; // "+" under the track labels → create dialog
}

/** Per-index tick style inside an hour cell (index 0 is the hour value). */
function tickClass(index: number): string {
  if (index === Math.floor(RULER_SPLIT / 2)) return `${styles.rulerTick} ${styles.rulerTickMed}`;
  if (index % 3 === 0) return styles.rulerTick;
  return `${styles.rulerTick} ${styles.rulerTickFaint}`;
}

export function Timeline(props: TimelineProps): JSX.Element {
  let panelEl: HTMLDivElement | undefined;
  let scrollEl: HTMLDivElement | undefined;

  const [panelW, setPanelW] = createSignal(1440);
  const [viewStartSec, setViewStartSec] = createSignal(
    Math.max(0, props.nowSec() - 6 * SEC_PER_HOUR),
  );
  // Add-mode pointer state.
  const [ghostSec, setGhostSec] = createSignal<number | null>(null);
  const [hoverRow, setHoverRow] = createSignal<number | null>(null);
  // Drag state mirrored from EventBars (row highlight + global tooltip lock).
  const [dragRow, setDragRow] = createSignal<number | null>(null);
  const [dragActive, setDragActive] = createSignal(false);

  // ---- geometry ----

  const labelW = () => LABEL_W[props.trackLabelMode()];
  // Ruler/rail/chart span the full content width; track labels overlay the left
  // as a sticky-style column (time-tracker). Hour width is fixed, not viewport-fit.
  const chartW = () => Math.max(1, panelW() - PAD_X * 2);
  const pxPerHour = () => HOUR_W;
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
    const startMs = performance.now();
    const step = (now: number): void => {
      const progress = Math.min(1, (now - startMs) / CENTER_MS);
      const ease = 1 - Math.pow(1 - progress, 3);
      const target = Math.max(0, props.nowSec() - (chartW() / 2 / pxPerHour()) * SEC_PER_HOUR);
      setViewStartSec(Math.max(0, from + (target - from) * ease));
      centerRaf = progress < 1 ? requestAnimationFrame(step) : 0;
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
    const panel = panelEl;
    if (panel === undefined) return;
    setPanelW(panel.offsetWidth);
    // Center "now" once the real width is known (fixed hour width → the seed
    // view start would otherwise leave "now" off-screen).
    setViewStartSec(Math.max(0, props.nowSec() - (chartW() / 2 / pxPerHour()) * SEC_PER_HOUR));
    const resizeObserver = new ResizeObserver(() => setPanelW(panel.offsetWidth));
    resizeObserver.observe(panel);
    onCleanup(() => resizeObserver.disconnect());

    const onWheel = (event: WheelEvent): void => {
      event.preventDefault();
      cancelCenter();
      const deltaSec = ((event.deltaX + event.deltaY) / pxPerHour()) * SEC_PER_HOUR;
      setViewStartSec((start) => Math.max(0, start + deltaSec));
    };
    panel.addEventListener("wheel", onWheel, { passive: false });
    onCleanup(() => panel.removeEventListener("wheel", onWheel));
  });

  // ---- add mode: Esc cancels; ghost cleared when the mode goes off ----

  createEffect(() => {
    if (!props.addMode()) {
      setGhostSec(null);
      setHoverRow(null);
      return;
    }
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") props.onSetAddMode(false);
    };
    window.addEventListener("keydown", onKey);
    onCleanup(() => window.removeEventListener("keydown", onKey));
  });

  const onAreaPointerMove = (event: PointerEvent): void => {
    if (!props.addMode() || scrollEl === undefined) return;
    const rect = scrollEl.getBoundingClientRect();
    const sec = secOfX(event.clientX - rect.left);
    setGhostSec(Math.max(0, Math.round(sec / 300) * 300)); // snap to 5 min
    const offsetY = event.clientY - rect.top - (RULER_H + RAIL_H);
    const row = Math.floor(offsetY / ROW_H);
    setHoverRow(offsetY >= 0 && row >= 0 && row < props.tracks().length ? row : null);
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
    const boundaries: number[] = [];
    const first = Math.floor(viewStartSec() / SEC_PER_DAY) + 1;
    const last = Math.floor(viewEndSec() / SEC_PER_DAY);
    for (let day = first; day <= last; day++) boundaries.push(day * SEC_PER_DAY);
    return boundaries;
  });
  /** Pinned label sits at 0, pushed left by the approaching next boundary. */
  const pinnedLeft = () => Math.min(0, xOf(currentDayStart() + SEC_PER_DAY) - STICKY_PUSH);

  const rulerHours = createMemo<{ x: number; value: number }[]>(() => {
    const hours: { x: number; value: number }[] = [];
    const first = Math.max(0, Math.floor(viewStartSec() / SEC_PER_HOUR));
    const last = Math.ceil(viewEndSec() / SEC_PER_HOUR);
    for (let hour = first; hour <= last; hour++) {
      hours.push({ x: xOf(hour * SEC_PER_HOUR) - RULER_SHIFT, value: hour % 24 });
    }
    return hours;
  });

  const cursorX = () => xOf(props.nowSec());
  const pastW = () => Math.min(cursorX(), chartW());

  const trackIndexOf = createMemo<Map<string, number>>(() => {
    const indexByTrackId = new Map<string, number>();
    props.tracks().forEach((track, index) => indexByTrackId.set(track.id, index));
    return indexByTrackId;
  });

  /** Highlighted row: add-mode hover or an in-flight drag transfer target. */
  const washRow = () => (props.addMode() ? hoverRow() : dragRow());

  const edgePillStyle = (): JSX.CSSProperties => ({
    position: "absolute",
    top: `${RULER_H + RAIL_H + chartH() / 2}px`,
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
    <div ref={panelEl} data-testid="timeline" data-tl-theme="dark" class={styles.panel}>
      {/* ---- toolbar row: label-mode + add-mode (tab chrome) ---- */}
      <header class={styles.toolbarRow}>
        <Toolbar>
          <For each={LABEL_MODE_TOGGLES}>
            {(item) => (
              <button
                type="button"
                aria-label={item.label}
                aria-pressed={props.trackLabelMode() === item.mode}
                title={item.label}
                onClick={() => props.onSetTrackLabelMode(item.mode)}
                class={styles.toolBtn}
                classList={{
                  [styles.toolBtnLabel]: true,
                  [styles.toolBtnActive]: props.trackLabelMode() === item.mode,
                }}
              >
                <Icon kind={item.icon} color="currentColor" size={16} />
              </button>
            )}
          </For>
        </Toolbar>
        <Toolbar>
          <button
            type="button"
            aria-label="Add event"
            aria-pressed={props.addMode()}
            title="Add event"
            onClick={() => props.onSetAddMode(!props.addMode())}
            class={styles.toolBtn}
            classList={{ [styles.toolBtnActive]: props.addMode() }}
          >
            <Icon kind="plus" color="currentColor" size={16} />
          </button>
          <button
            type="button"
            aria-label="Center timeline on current time"
            title="Center on now"
            onClick={centerOnNow}
            class={styles.toolBtn}
          >
            <Icon kind="signpost" color="currentColor" size={16} />
          </button>
        </Toolbar>
      </header>

      <div class={styles.body}>
        <div class={styles.backdropOverlay} />
        <div class={styles.editor}>
          <div class={styles.editorBody} classList={{ [styles.addCursor]: props.addMode() }}>
            <div class={styles.editorWrapper}>
              {/* ---- full-width scroll area (ruler, date rail & chart) with the track-label column overlaid on the left ---- */}
              <div class={styles.chartRow}>
                <div
                  ref={scrollEl}
                  onPointerMove={onAreaPointerMove}
                  onPointerLeave={onAreaPointerLeave}
                  onClick={onAreaClick}
                  class={styles.scrollArea}
                  style={{
                    "--chart-w": `${chartW()}px`,
                    "--ruler-h": `${RULER_H}px`,
                    "--rail-h": `${RAIL_H}px`,
                    "--chart-h": `${chartH()}px`,
                  }}
                >
                  {/* hour ruler — value + tick marks per hour (time-tracker TimeUnit) */}
                  <div class={styles.ruler} style={{ "--ruler-h": `${RULER_H}px` }}>
                    <Index each={rulerHours()}>
                      {(item) => (
                        <div
                          class={styles.rulerUnit}
                          style={{ "--x": `${item().x}px`, "--px-per-hour": `${pxPerHour()}px` }}
                        >
                          <div class={styles.rulerValue}>{item().value}</div>
                          <For each={RULER_TICK_SLOTS}>{(slot) => <span class={tickClass(slot)} />}</For>
                          <div />
                        </div>
                      )}
                    </Index>
                  </div>

                  {/* date rail — day/date labels under the ruler (time-tracker CursorHolder) */}
                  <div class={styles.dateBand} style={{ "--ruler-h": `${RULER_H}px`, "--rail-h": `${RAIL_H}px` }}>
                    <div class={styles.railLabel} style={{ "--x": `${pinnedLeft()}px` }}>
                      {formatDateLong(currentDayStart())}
                    </div>
                    <For each={dayBoundaries()}>
                      {(sec) => (
                        <div class={styles.railLabel} style={{ "--x": `${xOf(sec)}px` }}>
                          {formatDateLong(sec)}
                        </div>
                      )}
                    </For>
                    <Show when={props.addMode()}>
                      <div class={styles.addHint}>add mode on — esc to cancel</div>
                    </Show>
                  </div>

                  {/* chart */}
                  <div
                    class={styles.chart}
                    style={{
                      "--ruler-h": `${RULER_H}px`,
                      "--rail-h": `${RAIL_H}px`,
                      "--chart-h": `${chartH()}px`,
                    }}
                  >
                    {/* day-boundary vertical dividers (time-tracker rail delimiters) */}
                    <For each={dayBoundaries()}>
                      {(sec) => <div class={styles.dayDivider} style={{ "--x": `${xOf(sec)}px` }} />}
                    </For>
                    <Index each={props.tracks()}>
                      {(_, index) => <div class={styles.rowDivider} style={{ "--y": `${index * ROW_H}px` }} />}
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
              {(event) => {
                const trackIndex = () => trackIndexOf().get(event.trackId) ?? 0;
                const visible = createMemo(() => {
                  const leftPx = xOf(event.startSec);
                  const widthPx = Math.max((event.durSec / SEC_PER_HOUR) * pxPerHour(), MIN_BAR_W);
                  return leftPx < chartW() + CULL_PAD && leftPx + widthPx > -CULL_PAD;
                });
                return (
                  <Show when={visible()}>
                    <EventBar
                      event={event}
                      trackIndex={trackIndex}
                      tracks={props.tracks}
                      xOf={xOf}
                      pxPerHour={pxPerHour}
                      chartW={chartW}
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

          {/* now-cursor (time-tracker Cursor): chip on the date rail with a
              downward diamond at its foot; the accent line drops from the rail
              into the chart and never rises into the ruler above. */}
          <Show when={cursorX() >= 0 && cursorX() <= chartW()}>
            <div class={styles.cursor} style={{ left: `${cursorX()}px` }}>
              <span class={styles.cursorLine} aria-hidden="true" />
              <span class={styles.cursorDiamond} aria-hidden="true" />
              <div class={styles.cursorBody}>
                <span class={styles.cursorTail} aria-hidden="true" />
                <button
                  type="button"
                  class={styles.cursorChip}
                  onClick={(event) => {
                    event.stopPropagation();
                    props.onToggleCursorDate();
                  }}
                >
                  <Show when={props.cursorShowsDate()}>
                    <span>{formatDateMedium(props.nowSec())},&nbsp;</span>
                  </Show>
                  <span class={styles.cursorTime}>
                    {formatClockShort(props.nowSec(), props.timeFormat())}
                  </span>
                </button>
              </div>
            </div>
          </Show>

          {/* edge indicators when "now" is off-screen (§4.3.6) */}
          <Show when={cursorX() < 0}>
            <div
              style={{
                position: "absolute",
                left: "0",
                top: `${RULER_H + RAIL_H}px`,
                height: `${chartH()}px`,
                width: "56px",
                background: "linear-gradient(90deg, rgba(255,138,112,0.18), transparent)",
                "pointer-events": "none",
              }}
            />
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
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
                top: `${RULER_H + RAIL_H}px`,
                height: `${chartH()}px`,
                width: "56px",
                background: "linear-gradient(270deg, rgba(255,138,112,0.18), transparent)",
                "pointer-events": "none",
              }}
            />
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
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

                <div
                  class={styles.labelColumn}
                  style={{ "--label-w": `${labelW()}px`, "--ruler-h": `${RULER_H}px`, "--rail-h": `${RAIL_H}px` }}
                >
                  <For each={props.tracks()}>
                    {(track) => (
                      <div
                        class={styles.trackLabel}
                        classList={{
                          [styles.trackLabelIcon]: props.trackLabelMode() === "icon",
                          [styles.trackLabelHidden]: props.trackLabelMode() === "hidden",
                        }}
                        style={{ "--row-h": `${ROW_H}px` }}
                        onClick={() => {
                          if (props.trackLabelMode() !== "hidden") props.onTrackClick(track.id);
                        }}
                        title={props.trackLabelMode() !== "hidden" ? "Edit track" : undefined}
                      >
                        <Show when={props.trackLabelMode() !== "hidden" && track.icon !== null}>
                          <div class={styles.trackIcon}>
                            <Icon kind={track.icon!} color="var(--tl-text)" size={20} />
                          </div>
                        </Show>
                        <Show when={props.trackLabelMode() === "full"}>
                          <div class={styles.trackName}>{track.name}</div>
                          <div class={styles.trackPencil}>
                            <Icon kind="pencil" color="var(--tl-text)" size={16} />
                          </div>
                        </Show>
                      </div>
                    )}
                  </For>
                </div>
              </div>
            </div>
          </div>
        </div>

        <footer class={styles.footer}>
          <button type="button" onClick={() => props.onAddTrack()} class={styles.footerBtn}>
            <span class={styles.footerPlus}>+</span>
            <span>Add new track</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
