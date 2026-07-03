// EventDialog — create/edit an event (design/project/final-ui.jsx:272-299).
// Title, starts-at (date + time field-buttons expanding
// an inline DateTimePicker), lasts-for (number + unit, stored as seconds),
// description, 13 color swatches, track select. Validation: non-empty title,
// integer duration ≥ 1 s; start is clamped ≥ 0.

import { createSignal, Show, type JSX } from "solid-js";
import type { EventColor, TimeElement, TimeFormat, Track } from "../../state/types";
import { FP } from "../../styles/tokens";
import {
  SEC_PER_DAY,
  SEC_PER_HOUR,
  SEC_PER_MIN,
  formatClockShort,
  formatDateMedium,
} from "../../lib/calendar";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input, Label } from "../ui/Input";
import { Select } from "../ui/Select";
import { Textarea } from "../ui/Textarea";
import { Swatches } from "../ui/Swatches";
import { Icon } from "../ui/icons";
import { DateTimePicker } from "./DateTimePicker";
import styles from "./EventDialog.module.scss";

type DurUnit = "seconds" | "minutes" | "hours" | "days";

const UNIT_MULT: Record<DurUnit, number> = {
  seconds: 1,
  minutes: SEC_PER_MIN,
  hours: SEC_PER_HOUR,
  days: SEC_PER_DAY,
};

const UNIT_OPTIONS = (["seconds", "minutes", "hours", "days"] as DurUnit[]).map((unit) => ({
  value: unit,
  label: unit,
}));

/** Largest unit that divides durSec evenly. */
function largestUnit(durSec: number): DurUnit {
  if (durSec % SEC_PER_DAY === 0) return "days";
  if (durSec % SEC_PER_HOUR === 0) return "hours";
  if (durSec % SEC_PER_MIN === 0) return "minutes";
  return "seconds";
}

/** A button styled exactly like an input field (final-ui FInput with suffix). */
function FieldBtn(props: { label: string; text: string; onClick: () => void }): JSX.Element {
  return (
    <div class={styles.field}>
      <Label>{props.label}</Label>
      <button type="button" onClick={() => props.onClick()} class={styles.fieldBtn}>
        <span class={styles.fieldText}>{props.text}</span>
        <span class={styles.fieldSuffix}>▾</span>
      </button>
    </div>
  );
}

export function EventDialog(props: {
  mode: "create" | "edit";
  initial: TimeElement;
  tracks: Track[];
  timeFormat: TimeFormat;
  nowSec: number;
  onSave: (event: TimeElement) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}): JSX.Element {
  const initUnit = largestUnit(props.initial.durSec);
  const [title, setTitle] = createSignal(props.initial.title);
  const [startSec, setStartSec] = createSignal(props.initial.startSec);
  const [durValue, setDurValue] = createSignal(String(props.initial.durSec / UNIT_MULT[initUnit]));
  const [durUnit, setDurUnit] = createSignal<DurUnit>(initUnit);
  const [description, setDescription] = createSignal(props.initial.description);
  const [color, setColor] = createSignal<EventColor>(props.initial.color);
  const [trackId, setTrackId] = createSignal(props.initial.trackId);
  const [pickerOpen, setPickerOpen] = createSignal(false);
  const [titleError, setTitleError] = createSignal("");
  const [durError, setDurError] = createSignal("");

  const handleSave = () => {
    let ok = true;
    const trimmedTitle = title().trim();
    if (!trimmedTitle) {
      setTitleError("Title can't be empty");
      ok = false;
    }
    const dur = Number(durValue()) * UNIT_MULT[durUnit()];
    if (!Number.isFinite(dur) || !Number.isInteger(dur) || dur < 1) {
      setDurError("Must be at least 1 second");
      ok = false;
    }
    if (!ok) return;
    props.onSave({
      ...props.initial,
      title: trimmedTitle,
      description: description(),
      startSec: Math.max(0, startSec()),
      durSec: dur,
      color: color(),
      trackId: trackId(),
    });
  };

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        width={460}
        title="Event"
        onClose={() => props.onClose()}
        footer={
          <>
            <Show when={props.mode === "edit"}>
              <Button kind="danger" small onClick={() => props.onDelete?.(props.initial.id)}>
                <Icon kind="trash" color={FP.coralInk} size={13} /> Delete
              </Button>
            </Show>
            <div class={styles.spacer} />
            <Button kind="ghost" onClick={() => props.onClose()}>
              Cancel
            </Button>
            <Button kind="primary" onClick={handleSave}>
              {props.mode === "edit" ? "Save changes" : "Add event"}
            </Button>
          </>
        }
      >
        <Input
          label="Title"
          value={title()}
          onInput={(value) => {
            setTitle(value);
            setTitleError("");
          }}
          error={titleError() || undefined}
        />

        <div class={`${styles.grid} ${styles.gridStart}`}>
          <FieldBtn
            label="Starts at"
            text={formatDateMedium(startSec())}
            onClick={() => setPickerOpen((open) => !open)}
          />
          <FieldBtn
            label={"\u00A0"}
            text={formatClockShort(startSec(), props.timeFormat)}
            onClick={() => setPickerOpen((open) => !open)}
          />
        </div>

        <Show when={pickerOpen()}>
          <div class={styles.pickerBox}>
            <DateTimePicker
              valueSec={startSec()}
              onChange={setStartSec}
              timeFormat={props.timeFormat}
              todaySec={props.nowSec}
            />
          </div>
        </Show>

        <div class={`${styles.grid} ${styles.gridDuration}`}>
          <Input
            label="Lasts for"
            type="number"
            value={durValue()}
            onInput={(value) => {
              setDurValue(value);
              setDurError("");
            }}
            error={durError() || undefined}
          />
          <Select
            label={"\u00A0"}
            value={durUnit()}
            options={UNIT_OPTIONS}
            onChange={(value) => {
              setDurUnit(value as DurUnit);
              setDurError("");
            }}
          />
        </div>

        <Textarea label="Description" value={description()} onInput={setDescription} />

        <div>
          <Label>Color</Label>
          <Swatches selected={color()} onSelect={setColor} />
        </div>

        <Select
          label="Track"
          value={trackId()}
          options={props.tracks.map((track) => ({ value: track.id, label: track.name }))}
          onChange={setTrackId}
        />
      </Card>
    </Modal>
  );
}
