// DateTimePicker — embeddable calendar + time-of-day panel, ported from the
// DateTimeDialog body (design/project/final-ui.jsx:380-426). Month stepper with
// inline-editable year (min 0), 6×5 day grid (30 days/month),
// legend, hour/minute inputs and AM/PM segmented (12h mode only).

import { createMemo, createSignal, Show, type JSX, For } from "solid-js";
import type { TimeFormat } from "../../state/types";
import { FP } from "../../styles/tokens";
import { MONTHS_NAMES, YEAR, MONTH, DAY, HOUR, MINUTE, DAYS_IN_MONTH } from "../../constants/time";
import { getNow, type Time } from "../../utils/getNow";
import { IconBtn } from "../ui/IconBtn";
import { ChevronLeftIcon } from "../ui/icon/glyphs/chevron-left";
import { ChevronRightIcon } from "../ui/icon/glyphs/chevron-right";
import { Input } from "../ui/Input";
import { Segmented } from "../ui/Segmented";
import styles from "./DateTimePicker.module.scss";

const DAYS = Array.from({ length: DAYS_IN_MONTH }, (_, index) => index + 1);

const pad2 = (value: number): string => String(value).padStart(2, "0");

type ClampIntArgs = { value: number; min: number; max: number };
const clampInt = ({ value, min, max }: ClampIntArgs): number => Math.min(max, Math.max(min, value));

type DateTimePickerProps = {
  valueSec: number;
  onChange: (sec: number) => void;
  timeFormat: TimeFormat;
  todaySec?: number;
};

export function DateTimePicker(props: DateTimePickerProps): JSX.Element {
  const selected = createMemo(() => getNow(props.valueSec));
  const todayParts = createMemo<Time | null>(() => (props.todaySec != null ? getNow(props.todaySec) : null));

  // View month/year (what the grid shows) — starts at the selected date.
  const init = getNow(props.valueSec);
  const [viewMonth, setViewMonth] = createSignal(init.months);
  const [viewYear, setViewYear] = createSignal(init.years);

  // Inline year editing (click the year → number input, min 0).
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
        setViewYear(year => year - 1);
      }
    } else {
      setViewMonth(month => month - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth() === 11) {
      setViewMonth(0);
      setViewYear(year => year + 1);
    } else {
      setViewMonth(month => month + 1);
    }
  };

  const partsToSec = (parts: Time): number =>
    parts.years * YEAR + parts.months * MONTH + parts.days * DAY + parts.hours * HOUR + parts.minutes * MINUTE + parts.seconds;

  const commit = (patch: Partial<Time>) => {
    props.onChange(Math.max(0, partsToSec({ ...selected(), ...patch })));
  };

  const isSelected = (day: number) => selected().days + 1 === day && selected().months === viewMonth() && selected().years === viewYear();
  const isToday = (day: number) => {
    const today = todayParts();

    return today !== null && today.days + 1 === day && today.months === viewMonth() && today.years === viewYear();
  };

  // ---- time fields ----
  const hourDisplay = () => {
    const hour = selected().hours;

    if (props.timeFormat === "24h") return pad2(hour);

    return pad2(hour % 12 === 0 ? 12 : hour % 12);
  };

  const onHourInput = (raw: string) => {
    const value = parseInt(raw, 10);

    if (!Number.isFinite(value)) return;
    if (props.timeFormat === "24h") {
      commit({ hours: clampInt({ value, min: 0, max: 23 }) });
    } else {
      const isPM = selected().hours >= 12;

      commit({ hours: (clampInt({ value, min: 1, max: 12 }) % 12) + (isPM ? 12 : 0) });
    }
  };

  const onMinuteInput = (raw: string) => {
    const value = parseInt(raw, 10);

    if (!Number.isFinite(value)) return;
    commit({ minutes: clampInt({ value, min: 0, max: 59 }) });
  };

  const ampm = () => (selected().hours < 12 ? "AM" : "PM");
  const onAmPm = (value: string) => {
    commit({ hours: (selected().hours % 12) + (value === "PM" ? 12 : 0) });
  };

  return (
    <div class={styles.picker}>
      {/* month stepper */}
      <div class={styles.stepper}>
        <IconBtn title="Previous month" onClick={prevMonth}>
          <ChevronLeftIcon color={FP.primaryDeep} size="small" />
        </IconBtn>
        <div class={styles.monthLabel}>
          {MONTHS_NAMES[viewMonth()]} ·{" "}
          <Show
            when={yearEditing()}
            fallback={
              <span onClick={startYearEdit} class={styles.yearBtn} title="Click to edit the year">
                Year {viewYear()}
              </span>
            }
          >
            <input
              ref={input => setTimeout(() => input.focus(), 0)}
              type="number"
              min="0"
              value={yearDraft()}
              onInput={event => setYearDraft(event.currentTarget.value)}
              onBlur={commitYear}
              onKeyDown={event => {
                if (event.key === "Enter") commitYear();
                if (event.key === "Escape") {
                  // Cancel the year edit only — don't let the dialog close.
                  event.stopPropagation();
                  setYearEditing(false);
                }
              }}
              class={styles.yearInput}
            />
          </Show>
        </div>
        <IconBtn title="Next month" onClick={nextMonth}>
          <ChevronRightIcon color={FP.primaryDeep} size="small" />
        </IconBtn>
      </div>

      {/* day grid: 6 columns × 5 rows of 30 */}
      <div class={styles.dayGrid}>
        <For each={DAYS}>
          {day => (
            <button
              type="button"
              onClick={() => commit({ years: viewYear(), months: viewMonth(), days: day - 1 })}
              class={styles.day}
              classList={{ [styles.today]: isToday(day), [styles.selected]: isSelected(day) }}
            >
              {day}
            </button>
          )}
        </For>
      </div>

      {/* legend */}
      <div class={styles.legend}>
        <span class={styles.legendToday} />
        today
        <span class={styles.legendSelected} />
        selected
      </div>

      {/* time of day */}
      <div class={styles.timeGrid}>
        <Input label="Hour" type="number" suffix="▾" value={hourDisplay()} onInput={onHourInput} />
        <Input label="Minute" type="number" suffix="▾" value={pad2(selected().minutes)} onInput={onMinuteInput} />
        <Show when={props.timeFormat === "12h"}>
          <Segmented options={["AM", "PM"]} value={ampm()} onChange={onAmPm} small />
        </Show>
      </div>
    </div>
  );
}
