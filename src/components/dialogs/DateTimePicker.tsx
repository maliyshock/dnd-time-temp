// DateTimePicker — embeddable calendar + time-of-day panel, ported from the
// DateTimeDialog body (design/project/final-ui.jsx:380-426). Month stepper with
// inline-editable year (min 0, spec §4.1.1), 6×5 day grid (30 days/month),
// legend, hour/minute inputs and AM/PM segmented (12h mode only).

import { createMemo, createSignal, Show, type JSX } from "solid-js";
import type { TimeFormat } from "../../state/types";
import { FP } from "../../styles/tokens";
import { MONTHS, fromParts, toParts, type DateParts } from "../../lib/calendar";
import { IconBtn } from "../ui/IconBtn";
import { Input } from "../ui/Input";
import { Segmented } from "../ui/Segmented";

const DAYS = Array.from({ length: 30 }, (_, i) => i + 1);

const pad2 = (n: number): string => String(n).padStart(2, "0");
const clampInt = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

export function DateTimePicker(props: {
  valueSec: number;
  onChange: (sec: number) => void;
  timeFormat: TimeFormat;
  todaySec?: number;
}): JSX.Element {
  const selected = createMemo(() => toParts(props.valueSec));
  const todayParts = createMemo<DateParts | null>(() =>
    props.todaySec != null ? toParts(props.todaySec) : null,
  );

  // View month/year (what the grid shows) — starts at the selected date.
  const init = toParts(props.valueSec);
  const [viewMonth, setViewMonth] = createSignal(init.month);
  const [viewYear, setViewYear] = createSignal(init.year);

  // Inline year editing (click the year → number input, min 0; §4.1.1).
  const [yearEditing, setYearEditing] = createSignal(false);
  const [yearDraft, setYearDraft] = createSignal("");

  const startYearEdit = () => {
    setYearDraft(String(viewYear()));
    setYearEditing(true);
  };
  const commitYear = () => {
    const v = parseInt(yearDraft(), 10);
    // Reject negatives and garbage — the year can't go below 0.
    if (Number.isFinite(v) && v >= 0) setViewYear(v);
    setYearEditing(false);
  };

  const prevMonth = () => {
    if (viewMonth() === 0) {
      if (viewYear() > 0) {
        setViewMonth(11);
        setViewYear((y) => y - 1);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };
  const nextMonth = () => {
    if (viewMonth() === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const commit = (patch: Partial<DateParts>) => {
    props.onChange(Math.max(0, fromParts({ ...selected(), ...patch })));
  };

  const isSelected = (d: number) =>
    selected().day === d && selected().month === viewMonth() && selected().year === viewYear();
  const isToday = (d: number) => {
    const t = todayParts();
    return t !== null && t.day === d && t.month === viewMonth() && t.year === viewYear();
  };

  // ---- time fields ----
  const hourDisplay = () => {
    const h = selected().hour;
    if (props.timeFormat === "24h") return pad2(h);
    return pad2(h % 12 === 0 ? 12 : h % 12);
  };
  const onHourInput = (raw: string) => {
    const v = parseInt(raw, 10);
    if (!Number.isFinite(v)) return;
    if (props.timeFormat === "24h") {
      commit({ hour: clampInt(v, 0, 23) });
    } else {
      const isPM = selected().hour >= 12;
      commit({ hour: (clampInt(v, 1, 12) % 12) + (isPM ? 12 : 0) });
    }
  };
  const onMinuteInput = (raw: string) => {
    const v = parseInt(raw, 10);
    if (!Number.isFinite(v)) return;
    commit({ minute: clampInt(v, 0, 59) });
  };
  const ampm = () => (selected().hour < 12 ? "AM" : "PM");
  const onAmPm = (v: string) => {
    commit({ hour: (selected().hour % 12) + (v === "PM" ? 12 : 0) });
  };

  return (
    <div style={{ display: "flex", "flex-direction": "column", gap: "14px", "font-family": FP.font }}>
      {/* month stepper */}
      <div style={{ display: "flex", "align-items": "center", gap: "8px" }}>
        <IconBtn kind="chev-l" title="Previous month" onClick={prevMonth} />
        <div
          style={{
            flex: "1",
            "text-align": "center",
            "font-size": "15px",
            "font-weight": "600",
            color: FP.ink,
          }}
        >
          {MONTHS[viewMonth()]} ·{" "}
          <Show
            when={yearEditing()}
            fallback={
              <span onClick={startYearEdit} style={{ cursor: "pointer" }} title="Click to edit the year">
                Year {viewYear()}
              </span>
            }
          >
            <input
              ref={(el) => setTimeout(() => el.focus(), 0)}
              type="number"
              min="0"
              value={yearDraft()}
              onInput={(e) => setYearDraft(e.currentTarget.value)}
              onBlur={commitYear}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitYear();
                if (e.key === "Escape") {
                  // Cancel the year edit only — don't let the dialog close.
                  e.stopPropagation();
                  setYearEditing(false);
                }
              }}
              style={{
                width: "76px",
                "font-family": "inherit",
                "font-size": "15px",
                "font-weight": "600",
                color: FP.ink,
                background: FP.inputBg,
                border: `1.5px solid ${FP.line}`,
                "border-radius": "8px",
                padding: "1px 6px",
                outline: "none",
              }}
            />
          </Show>
        </div>
        <IconBtn kind="chev-r" title="Next month" onClick={nextMonth} />
      </div>

      {/* day grid: 6 columns × 5 rows of 30 */}
      <div style={{ display: "grid", "grid-template-columns": "repeat(6, 1fr)", gap: "4px" }}>
        {DAYS.map((d) => (
          <button
            type="button"
            onClick={() => commit({ year: viewYear(), month: viewMonth(), day: d })}
            style={{
              height: "36px",
              "border-radius": "10px",
              display: "flex",
              "align-items": "center",
              "justify-content": "center",
              "font-size": "13px",
              "font-weight": "600",
              "font-family": "inherit",
              background: isSelected(d) ? FP.yellow : isToday(d) ? FP.chip : "transparent",
              color: isSelected(d) ? FP.yellowInk : isToday(d) ? FP.primaryDeep : FP.ink,
              outline: isToday(d) ? `1.5px dashed ${FP.primary}` : "none",
              "outline-offset": "-1.5px",
            }}
          >
            {d}
          </button>
        ))}
      </div>

      {/* legend */}
      <div style={{ display: "flex", "align-items": "center", gap: "6px", "font-size": "11px", color: FP.subSoft }}>
        <span
          style={{
            width: "10px",
            height: "10px",
            "border-radius": "3px",
            background: FP.chip,
            outline: `1.5px dashed ${FP.primary}`,
            "outline-offset": "-1.5px",
            display: "inline-block",
          }}
        />
        today
        <span
          style={{
            width: "10px",
            height: "10px",
            "border-radius": "3px",
            background: FP.yellow,
            display: "inline-block",
            "margin-left": "10px",
          }}
        />
        selected
      </div>

      {/* time of day */}
      <div style={{ display: "grid", "grid-template-columns": "1fr 1fr auto", gap: "10px", "align-items": "end" }}>
        <Input label="Hour" type="number" suffix="▾" value={hourDisplay()} onInput={onHourInput} />
        <Input label="Minute" type="number" suffix="▾" value={pad2(selected().minute)} onInput={onMinuteInput} />
        <Show when={props.timeFormat === "12h"}>
          <Segmented options={["AM", "PM"]} value={ampm()} onChange={onAmPm} small />
        </Show>
      </div>
    </div>
  );
}
