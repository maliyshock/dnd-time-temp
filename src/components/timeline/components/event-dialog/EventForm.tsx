import { createSignal, Show, type JSX } from "solid-js";
import { store } from "../../../../state/appStore";
import { dialogStore } from "../../../../state/dialogStore";
import type { EventColor, TimeElement, TimeFormat, Track } from "../../../../state/types";
import { FP } from "../../../../styles/tokens";
import { DAY, HOUR, MINUTE } from "../../../../constants/time";
import { formatClockShort, formatDateMedium } from "../../../../utils/calendar";
import { Card } from "../../../ui/Card";
import { Button } from "../../../ui/Button";
import { Input, Label } from "../../../ui/Input";
import { Select } from "../../../ui/Select";
import { Textarea } from "../../../ui/Textarea";
import { Swatches } from "../../../ui/Swatches";
import { TrashIcon } from "../../../ui/icon/glyphs/trash";
import { DateTimePicker } from "../../../dialogs/DateTimePicker";
import styles from "./EventForm.module.scss";

export type EventFormState = {
  event: TimeElement;
  tracks: Track[];
  timeFormat: TimeFormat;
  nowSec: number;
};

// TODO: wrong should be connected with global config
type DurUnit = "seconds" | "minutes" | "hours" | "days";

const UNIT_MULT: Record<DurUnit, number> = {
  seconds: 1,
  minutes: MINUTE,
  hours: HOUR,
  days: DAY,
};

const UNIT_OPTIONS = (["seconds", "minutes", "hours", "days"] as DurUnit[]).map(unit => ({
  value: unit,
  label: unit,
}));

/** Largest unit that divides durSec evenly. */
function largestUnit(durSec: number): DurUnit {
  if (durSec % DAY === 0) return "days";
  if (durSec % HOUR === 0) return "hours";
  if (durSec % MINUTE === 0) return "minutes";

  return "seconds";
}

type FieldBtnProps = {
  label: string;
  text: string;
  onClick: () => void;
};

/** A button styled exactly like an input field (final-ui FInput with suffix). */
function FieldBtn(props: FieldBtnProps): JSX.Element {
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

type EventFormProps = {
  initState: EventFormState;
};

export function EventForm(props: EventFormProps): JSX.Element {
  const event = props.initState.event;
  const isExisting = store.activeWorld().events.some(candidate => candidate.id === event.id);
  const initUnit = largestUnit(event.durSec);
  const [title, setTitle] = createSignal(event.title);
  const [startSec, setStartSec] = createSignal(event.startSec);
  const [durValue, setDurValue] = createSignal(String(event.durSec / UNIT_MULT[initUnit]));
  const [durUnit, setDurUnit] = createSignal<DurUnit>(initUnit);
  const [description, setDescription] = createSignal(event.description);
  const [color, setColor] = createSignal<EventColor>(event.color);
  const [trackId, setTrackId] = createSignal(event.trackId);
  const [pickerOpen, setPickerOpen] = createSignal(false);
  const [titleError, setTitleError] = createSignal("");
  const [durError, setDurError] = createSignal("");
  const close = () => dialogStore.clear();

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
    store.upsertEvent({
      ...event,
      title: trimmedTitle,
      description: description(),
      startSec: Math.max(0, startSec()),
      durSec: dur,
      color: color(),
      trackId: trackId(),
    });
    close();
  };

  const footer = (
    <>
      <Show when={isExisting}>
        <Button
          kind="danger"
          small
          onClick={() => {
            store.deleteEvent(event.id);
            close();
          }}
        >
          <TrashIcon color={FP.coralInk} size="small" /> Delete
        </Button>
      </Show>
      <div class={styles.spacer} />
      <Button kind="ghost" onClick={close}>
        Cancel
      </Button>
      <Button kind="primary" onClick={handleSave}>
        {isExisting ? "Save changes" : "Add event"}
      </Button>
    </>
  );

  return (
    <Card title="Event" onClose={close} footer={footer}>
      <Input
        label="Title"
        value={title()}
        onInput={value => {
          setTitle(value);
          setTitleError("");
        }}
        error={titleError() || undefined}
      />

      <div class={`${styles.grid} ${styles.gridStart}`}>
        <FieldBtn label="Starts at" text={formatDateMedium(startSec())} onClick={() => setPickerOpen(open => !open)} />
        <FieldBtn label={" "} text={formatClockShort(startSec(), props.initState.timeFormat)} onClick={() => setPickerOpen(open => !open)} />
      </div>

      <Show when={pickerOpen()}>
        <div class={styles.pickerBox}>
          <DateTimePicker valueSec={startSec()} onChange={setStartSec} timeFormat={props.initState.timeFormat} todaySec={props.initState.nowSec} />
        </div>
      </Show>

      <div class={`${styles.grid} ${styles.gridDuration}`}>
        <Input
          label="Lasts for"
          type="number"
          value={durValue()}
          onInput={value => {
            setDurValue(value);
            setDurError("");
          }}
          error={durError() || undefined}
        />
        <Select
          label={" "} // TODO: this looks weird
          value={durUnit()}
          options={UNIT_OPTIONS}
          onChange={value => {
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

      <Select label="Track" value={trackId()} options={props.initState.tracks.map(track => ({ value: track.id, label: track.name }))} onChange={setTrackId} />
    </Card>
  );
}
