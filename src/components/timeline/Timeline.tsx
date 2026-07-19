import { batch, createEffect, createMemo, createSignal, For, Index, onCleanup, onMount, Show, type JSX } from "solid-js";
import { store } from "../../state/appStore";
import { dialogStore } from "../../state/dialogStore";
import type { TimeElement, TimeFormat, Track, TrackLabelMode } from "../../state/types";
import { DAY, HOUR } from "../../constants/time";
import { formatClockShort, formatDateLong, formatDateMedium } from "../../utils/calendar";
import { PencilIcon } from "../ui/icon/glyphs/pencil";
import { ChevronLeftIcon } from "../ui/icon/glyphs/chevron-left";
import { ChevronRightIcon } from "../ui/icon/glyphs/chevron-right";
import { TRACK_ICONS } from "../ui/icon/trackIcons";
import { HourRuler } from "./components/HourRuler";
import { TimelineHeader } from "./components/TimelineHeader";
import { EventBar } from "./EventBar";
import { ROW_H } from "./geometry";
import { ADD_SNAP_SEC, OFFSCREEN_RENDER_BUFFER_PX, DATE_RAIL_H, HOUR_W, LABEL_W, MIN_BAR_W, PANEL_PAD_X, RULER_H, TIME_JUMP_MIN_SEC } from "./constants";
import { CONTENT_CHUNK_SEC, timelineBounds } from "./utils/timelineBounds";
import { rangesOverlap } from "./utils/rangesOverlap";
import { timeToPx } from "./utils/timeToPx";
import { unitTicksInRange } from "./utils/unitTicksInRange";
import { pxToTime } from "../../utils/pxToTime";
import styles from "./Timeline.module.scss";

export type TimelineProps = {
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
  onEventChange: (event: TimeElement) => void; // commit after drag move/resize/track transfer
};

export function Timeline(props: TimelineProps): JSX.Element {
  const handleEditEvent = (event: TimeElement) => {
    batch(() => {
      store.setDialogEvent({ trackId: event.trackId, startSec: event.startSec, id: event.id });
      dialogStore.setActive("event");
    });
  };

  const handleCreateEvent = (context: { trackId: string; startSec: number }) => {
    batch(() => {
      store.setDialogEvent(context);
      dialogStore.setActive("event");
    });
  };

  const handleEditTrack = (id: string) => {
    batch(() => {
      store.setEditingTrackId(id);
      dialogStore.setActive("track");
    });
  };

  const handleCreateTrack = () => {
    batch(() => {
      store.setEditingTrackId(null);
      dialogStore.setActive("track");
    });
  };

  let panelEl: HTMLDivElement | undefined;
  let scrollEl: HTMLDivElement | undefined;

  const [panelW, setPanelW] = createSignal(1440);
  const [scrollLeftPx, setScrollLeftPx] = createSignal(0);
  // Game time is unbounded, so the scroller holds a finite day-aligned content
  // window around the view; scrolling near an edge (or time jumps) move it.
  const initialWindow = timelineBounds({ current: { startSec: 0, endSec: 0 }, fromSec: props.nowSec(), toSec: props.nowSec() });
  const [contentStartSec, setContentStartSec] = createSignal(initialWindow.startSec);
  const [contentEndSec, setContentEndSec] = createSignal(initialWindow.endSec);
  // Add-mode pointer state.
  const [ghostSec, setGhostSec] = createSignal<number | null>(null);
  const [hoverRow, setHoverRow] = createSignal<number | null>(null);
  // Drag state mirrored from EventBars (row highlight + global tooltip lock).
  const [dragRow, setDragRow] = createSignal<number | null>(null);
  const [dragActive, setDragActive] = createSignal(false);

  const labelColumnWidth = () => LABEL_W[props.trackLabelMode()];
  // The chart lives inside a native horizontal scroller: xForSec maps game-time
  // to content coords (contentStartSec → x 0) and scrollLeft defines the view.
  const chartWidth = () => Math.max(1, panelW() - PANEL_PAD_X * 2);
  const pixelsPerHour = () => HOUR_W;
  const chartHeight = () => props.tracks().length * ROW_H;
  const durationToPx = (durSec: number): number => timeToPx({ unitWidth: pixelsPerHour(), time: durSec });
  const pxToDuration = (px: number): number => pxToTime({ unitWidth: pixelsPerHour(), px });
  const xForSec = (sec: number): number => durationToPx(sec - contentStartSec());
  const viewStartSec = () => contentStartSec() + pxToDuration(scrollLeftPx());
  const secForX = (pixelX: number): number => viewStartSec() + pxToDuration(pixelX);
  const viewEndSec = () => secForX(chartWidth());
  const contentWidth = () => xForSec(contentEndSec());
  const dayWidth = () => durationToPx(DAY);

  /** Resize the content window to fit the span; a start shift compensates
      scrollLeft so the visible game-time stays put. */
  const coverSpan = (fromSec: number, toSec: number): void => {
    const current = { startSec: contentStartSec(), endSec: contentEndSec() };
    const next = timelineBounds({ current, fromSec, toSec });

    if (next === current) return;
    // scrollLeft compensation stays outside the batch: the browser clamps
    // scrollLeft to scrollWidth, so the grown content width must reach the DOM
    // (on batch flush) before the assignment.
    batch(() => {
      setContentEndSec(next.endSec);
      setContentStartSec(next.startSec);
    });
    if (next.startSec === current.startSec) return;
    const scroller = scrollEl;

    if (scroller !== undefined) {
      scroller.scrollLeft += durationToPx(current.startSec - next.startSec);
      setScrollLeftPx(scroller.scrollLeft);
    }
  };

  // Keep the window fed while time runs nearby; far jumps are re-anchored by
  // centerOnNow instead, so a distant "now" never drags the window around.
  createEffect(() => {
    const now = props.nowSec();
    const nearWindow = now >= contentStartSec() - CONTENT_CHUNK_SEC && now <= contentEndSec() + CONTENT_CHUNK_SEC;

    if (nearWindow) coverSpan(now, now);
  });

  const centerOnNow = (): void => {
    const scroller = scrollEl;

    if (scroller === undefined) return;
    const now = props.nowSec();
    const farJump = now < contentStartSec() - CONTENT_CHUNK_SEC || now > contentEndSec() + CONTENT_CHUNK_SEC;

    coverSpan(now, now);
    scroller.scrollTo({
      left: Math.max(0, xForSec(now) - chartWidth() / 2),
      behavior: farJump ? "auto" : "smooth",
    });
    // A smooth scroll syncs the signal via onScroll as it animates; an instant
    // one lands before the scroll event fires, so sync eagerly.
    if (farJump) setScrollLeftPx(scroller.scrollLeft);
  };

  // Discrete time jumps (date picker apply, big steps, background catch-up)
  // that land the cursor outside the visible window re-center the view —
  // otherwise "selecting a day in the calendar" appears to do nothing.
  let prevNow = props.nowSec();

  createEffect(() => {
    const now = props.nowSec();
    const jump = Math.abs(now - prevNow);

    prevNow = now;
    if (jump < TIME_JUMP_MIN_SEC) return;
    if (now >= viewStartSec() && now <= viewEndSec()) return;
    centerOnNow();
  });

  // ---- panel measurement + initial centering ----

  onMount(() => {
    const panel = panelEl;
    const scroller = scrollEl;

    if (panel === undefined || scroller === undefined) return;
    // The panel can measure 0 on mount (layout not settled yet), so "now" is
    // centered on the first nonzero measurement instead of unconditionally.
    let centeredOnce = false;
    const measure = (): void => {
      setPanelW(panel.offsetWidth);
      if (centeredOnce || panel.offsetWidth === 0) return;
      centeredOnce = true;
      scroller.scrollLeft = Math.max(0, xForSec(props.nowSec()) - chartWidth() / 2);
      setScrollLeftPx(scroller.scrollLeft);
    };

    measure();
    const resizeObserver = new ResizeObserver(measure);

    resizeObserver.observe(panel);
    onCleanup(() => resizeObserver.disconnect());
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
    const sec = secForX(event.clientX - rect.left);

    setGhostSec(Math.max(0, Math.round(sec / ADD_SNAP_SEC) * ADD_SNAP_SEC));
    const offsetY = event.clientY - rect.top - (RULER_H + DATE_RAIL_H);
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
    const row = hoverRow(); // TODO: why it is not in SCSS ?
    const sec = ghostSec();

    if (row === null || sec === null) return;
    const track = props.tracks()[row];

    if (track !== undefined) {
      props.onSetAddMode(false);
      handleCreateEvent({ trackId: track.id, startSec: sec });
    }
  };

  // ---- derived render data ----

  // Single virtualization range for ruler ticks, rail days, day dividers and
  // event bars: the viewport padded by the offscreen buffer, clipped to the
  // content bounds.
  const renderWindow = createMemo(() => ({
    fromSec: Math.max(contentStartSec(), secForX(-OFFSCREEN_RENDER_BUFFER_PX)),
    toSec: Math.min(contentEndSec(), secForX(chartWidth() + OFFSCREEN_RENDER_BUFFER_PX)),
  }));

  const railDays = createMemo<number[]>(() => unitTicksInRange({ ...renderWindow(), unitSec: DAY }));
  const rulerHours = createMemo<number[]>(() => unitTicksInRange({ ...renderWindow(), unitSec: HOUR }));

  const cursorX = () => xForSec(props.nowSec());
  const cursorViewX = () => cursorX() - scrollLeftPx();

  const trackIndexOf = createMemo<Map<string, number>>(() => {
    const indexByTrackId = new Map<string, number>();

    props.tracks().forEach((track, index) => indexByTrackId.set(track.id, index));

    return indexByTrackId;
  });

  /** Highlighted row: add-mode hover or an in-flight drag transfer target. */
  const washRow = () => (props.addMode() ? hoverRow() : dragRow());

  const pillTop = () => `${RULER_H + DATE_RAIL_H + chartHeight() / 2}px`;

  return (
    <div ref={panelEl} data-testid="timeline" data-tl-theme="dark" class={styles.panel}>
      <TimelineHeader
        trackLabelMode={props.trackLabelMode}
        onSetTrackLabelMode={props.onSetTrackLabelMode}
        addMode={props.addMode}
        onSetAddMode={props.onSetAddMode}
        onCenterOnNow={centerOnNow}
      />

      <div class={styles.body}>
        <div class={styles.backdropOverlay} />
        <div class={styles.editor}>
          <div class={styles.editorBody} classList={{ [styles.addCursor]: props.addMode() }}>
            <div class={styles.editorWrapper}>
              {/* ---- native horizontal scroller (ruler, date rail & chart) with the track-label column overlaid on the left ---- */}
              {/* TODO: Refactor these variables, it is hard to read an understand - where these styles applies to*/}
              <div
                class={styles.chartRow}
                style={{
                  "--chart-w": `${chartWidth()}px`,
                  "--ruler-h": `${RULER_H}px`,
                  "--rail-h": `${DATE_RAIL_H}px`,
                  "--chart-h": `${chartHeight()}px`,
                }}
              >
                <div
                  ref={scrollEl}
                  onScroll={event => {
                    setScrollLeftPx(event.currentTarget.scrollLeft);
                    coverSpan(viewStartSec(), viewEndSec());
                  }}
                  onPointerMove={onAreaPointerMove}
                  onPointerLeave={onAreaPointerLeave}
                  onClick={onAreaClick}
                  class={styles.scrollArea}
                >
                  <div class={styles.content} style={{ width: `${contentWidth()}px` }}>
                    <div class={styles.ruler}>
                      <HourRuler hours={rulerHours} xForSec={xForSec} pixelsPerHour={pixelsPerHour} />
                    </div>

                    {/* date rail — a sticky label per day pins to the left edge and
                      is pushed out by its own day segment ending */}
                    <div class={styles.dateBand}>
                      <For each={railDays()}>
                        {sec => (
                          <div class={styles.railSegment} style={{ left: `${xForSec(sec)}px`, width: `${dayWidth()}px` }}>
                            <div class={styles.railLabel}>{formatDateLong(sec)}</div>
                          </div>
                        )}
                      </For>
                    </div>

                    {/* chart */}
                    <div class={styles.chart}>
                      {/* day-boundary vertical dividers (time-tracker rail delimiters) */}
                      <For each={railDays()}>{sec => <div class={styles.dayDivider} style={{ "--x": `${xForSec(sec)}px` }} />}</For>
                      <Index each={props.tracks()}>{(_, index) => <div class={styles.rowDivider} style={{ "--y": `${index * ROW_H}px` }} />}</Index>

                      {/* past wash up to the cursor */}
                      <Show when={cursorX() > 0}>
                        <div
                          style={{
                            "position": "absolute",
                            "left": "0",
                            "top": "0",
                            "bottom": "0",
                            "width": `${Math.min(cursorX(), contentWidth())}px`,
                            "background": "rgba(140,180,205,0.08)",
                            "pointer-events": "none",
                          }}
                        />
                      </Show>

                      {/* event bars (culled outside the render window) */}
                      <For each={props.events()}>
                        {event => {
                          const trackIndex = () => trackIndexOf().get(event.trackId) ?? 0;
                          const visible = createMemo(() => {
                            const { fromSec, toSec } = renderWindow();
                            const spanSec = Math.max(event.durSec, pxToDuration(MIN_BAR_W));

                            return rangesOverlap({ aFrom: fromSec, aTo: toSec, bFrom: event.startSec, bTo: event.startSec + spanSec });
                          });

                          return (
                            <Show when={visible()}>
                              <EventBar
                                event={event}
                                trackIndex={trackIndex}
                                tracks={props.tracks}
                                xForSec={xForSec}
                                pixelsPerHour={pixelsPerHour}
                                chartWidth={chartWidth}
                                viewLeft={scrollLeftPx}
                                nowSec={props.nowSec}
                                timeFormat={props.timeFormat}
                                addMode={props.addMode}
                                anyDragActive={dragActive}
                                onSetDragActive={setDragActive}
                                onSetDragTargetRow={setDragRow}
                                onClick={handleEditEvent}
                                onChange={props.onEventChange}
                              />
                            </Show>
                          );
                        }}
                      </For>

                      {/*TODO: move away from inline styles*/}
                      {/* highlighted row: add-mode hover / drag transfer target */}
                      <Show when={washRow() !== null}>
                        <div
                          style={{
                            "position": "absolute",
                            "left": "0",
                            "right": "0",
                            "top": `${(washRow() ?? 0) * ROW_H}px`,
                            "height": `${ROW_H}px`,
                            "background": "rgba(255,214,107,0.14)",
                            "box-shadow": "inset 0 0 0 1.5px rgba(255,193,40,0.55)",
                            "pointer-events": "none",
                            "z-index": "2",
                          }}
                        />
                      </Show>
                    </div>

                    <Show when={cursorX() >= 0 && cursorX() <= contentWidth()}>
                      <div class={styles.cursor} style={{ left: `${cursorX()}px` }}>
                        <span class={styles.cursorLine} aria-hidden="true" />
                        <span class={styles.cursorDiamond} aria-hidden="true" />
                        <div class={styles.cursorBody}>
                          <span class={styles.cursorTail} aria-hidden="true" />
                          <button
                            type="button"
                            class={styles.cursorChip}
                            onClick={event => {
                              event.stopPropagation();
                              props.onToggleCursorDate();
                            }}
                          >
                            <Show when={props.cursorShowsDate()}>
                              <span>{formatDateMedium(props.nowSec())},&nbsp;</span>
                            </Show>
                            <span class={styles.cursorTime}>{formatClockShort(props.nowSec(), props.timeFormat())}</span>
                          </button>
                        </div>
                      </div>
                    </Show>

                    {/* add-mode ghost cursor */}
                    <Show when={props.addMode() && ghostSec() !== null}>
                      <div class={styles.ghostCursor} style={{ "--ghost-x": `${xForSec(ghostSec() ?? 0) - 1}px` }}>
                        <div class={styles.ghostPill}>click to place · {formatClockShort(ghostSec() ?? 0, props.timeFormat())}</div>
                      </div>
                    </Show>
                  </div>
                </div>

                {/* viewport-anchored chrome over the scroller: edge indicators
                    when "now" is off-screen + the add-mode hint */}
                <div class={styles.edgeLayer}>
                  <Show when={cursorViewX() < 0}>
                    <div
                      class={`${styles.edgeWash} ${styles.edgeWashLeft}`}
                      style={{ "--wash-top": `${RULER_H + DATE_RAIL_H}px`, "--wash-h": `${chartHeight()}px` }}
                    />
                    <button
                      type="button"
                      onClick={event => {
                        event.stopPropagation();
                        centerOnNow();
                      }}
                      class={`${styles.edgePill} ${styles.edgePillLeft}`}
                      style={{ "--pill-top": pillTop() }}
                    >
                      <ChevronLeftIcon color="#FFFFFF" size="s12" />
                      <span>now · {formatClockShort(props.nowSec(), props.timeFormat())}</span>
                    </button>
                  </Show>
                  <Show when={cursorViewX() > chartWidth()}>
                    <div
                      class={`${styles.edgeWash} ${styles.edgeWashRight}`}
                      style={{ "--wash-top": `${RULER_H + DATE_RAIL_H}px`, "--wash-h": `${chartHeight()}px` }}
                    />
                    {/*TODO: why it is not a component?*/}
                    <button
                      type="button"
                      onClick={event => {
                        event.stopPropagation();
                        centerOnNow();
                      }}
                      class={`${styles.edgePill} ${styles.edgePillRight}`}
                      style={{ "--pill-top": pillTop() }}
                    >
                      <span>now · {formatClockShort(props.nowSec(), props.timeFormat())}</span>

                      {/*TODO: property should not be a color value. It should be human readable abstraction name attached to the color through design system tokens. Otherwise it is hard to read and undersatnd what is this collor + unconsistancy issues*/}
                      <ChevronRightIcon color="#FFFFFF" size="s12" />
                    </button>
                  </Show>
                  <Show when={props.addMode()}>
                    <div class={styles.addHint}>add mode on — esc to cancel</div>
                  </Show>
                </div>

                <div class={styles.labelColumn} style={{ "--label-w": `${labelColumnWidth()}px` }}>
                  <For each={props.tracks()}>
                    {track => (
                      <div
                        class={styles.trackLabel}
                        classList={{
                          [styles.trackLabelIcon]: props.trackLabelMode() === "icon",
                          [styles.trackLabelHidden]: props.trackLabelMode() === "hidden",
                        }}
                        style={{ "--row-h": `${ROW_H}px` }}
                        onClick={() => {
                          if (props.trackLabelMode() !== "hidden") handleEditTrack(track.id);
                        }}
                        title={props.trackLabelMode() !== "hidden" ? "Edit track" : undefined}
                      >
                        <Show when={props.trackLabelMode() !== "hidden" && track.icon !== null}>
                          <div class={styles.trackIcon}>
                            {(() => {
                              const Glyph = TRACK_ICONS[track.icon!];

                              return <Glyph color="var(--tl-text)" size="s20" />;
                            })()}
                          </div>
                        </Show>
                        <Show when={props.trackLabelMode() === "full"}>
                          <div class={styles.trackName}>{track.name}</div>
                          <div class={styles.trackPencil}>
                            {/*todo: prop color should have a human readable name like "pink" or "wheat" or "white"*/}
                            <PencilIcon color="var(--tl-text)" size="s16" />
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
          <button type="button" onClick={() => handleCreateTrack()} class={styles.footerBtn}>
            <span class={styles.footerPlus}>+</span>
            <span>Add new track</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
