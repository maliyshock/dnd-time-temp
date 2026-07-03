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

const DAYS = Array.from({ length: 30 }, (_, index) => index + 1);

const pad2 = (value: number): string => String(value).padStart(2, "0");
const clampInt = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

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
    const year = parseInt(yearDraft(), 10);
    // Reject negatives and garbage — the year can't go below 0.
    if (Number.isFinite(year) && year >= 0) setViewYear(year);
    setYearEditing(false);
  };

  const prevMonth = () => {
    if (viewMonth() === 0) {
      if (viewYear() > 0) {
        setViewMonth(11);
        setViewYear((year) => year - 1);
      }
    } else {
      setViewMonth((month) => month - 1);
    }
  };
  const nextMonth = () => {
    if (viewMonth() === 11) {
      setViewMonth(0);
      setViewYear((year) => year + 1);
    } else {
      setViewMonth((month) => month + 1);
    }
  };

  const commit = (patch: Partial<DateParts>) => {
    props.onChange(Math.max(0, fromParts({ ...selected(), ...patch })));
  };

  const isSelected = (day: number) =>
    selected().day === day && selected().month === viewMonth() && selected().year === viewYear();
  const isToday = (day: number) => {
    const today = todayParts();
    return today !== null && today.day === day && today.month === viewMonth() && today.year === viewYear();
  };

  // ---- time fields ----
  const hourDisplay = () => {
    const hour = selected().hour;
    if (props.timeFormat === "24h") return pad2(hour);
    return pad2(hour % 12 === 0 ? 12 : hour % 12);
  };
  const onHourInput = (raw: string) => {
    const value = parseInt(raw, 10);
    if (!Number.isFinite(value)) return;
    if (props.timeFormat === "24h") {
      commit({ hour: clampInt(value, 0, 23) });
    } else {
      const isPM = selected().hour >= 12;
      commit({ hour: (clampInt(value, 1, 12) % 12) + (isPM ? 12 : 0) });
    }
  };
  const onMinuteInput = (raw: string) => {
    const value = parseInt(raw, 10);
    if (!Number.isFinite(value)) return;
    commit({ minute: clampInt(value, 0, 59) });
  };
  const ampm = () => (selected().hour < 12 ? "AM" : "PM");
  const onAmPm = (value: string) => {
    commit({ hour: (selected().hour % 12) + (value === "PM" ? 12 : 0) });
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
              ref={(input) => setTimeout(() => input.focus(), 0)}
              type="number"
              min="0"
              value={yearDraft()}
              onInput={(event) => setYearDraft(event.currentTarget.value)}
              onBlur={commitYear}
              onKeyDown={(event) => {
                if (event.key === "Enter") commitYear();
                if (event.key === "Escape") {
                  // Cancel the year edit only — don't let the dialog close.
                  event.stopPropagation();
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
        {DAYS.map((day) => (
          <button
            type="button"
            onClick={() => commit({ year: viewYear(), month: viewMonth(), day })}
            style={{
              height: "36px",
              "border-radius": "10px",
              display: "flex",
              "align-items": "center",
              "justify-content": "center",
              "font-size": "13px",
              "font-weight": "600",
              "font-family": "inherit",
              background: isSelected(day) ? FP.yellow : isToday(day) ? FP.chip : "transparent",
              color: isSelected(day) ? FP.yellowInk : isToday(day) ? FP.primaryDeep : FP.ink,
              outline: isToday(day) ? `1.5px dashed ${FP.primary}` : "none",
              "outline-offset": "-1.5px",
            }}
          >
            {day}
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
