// DateTimeDialog — "Set date & time" (design/project/final-ui.jsx:380-426).
// Wraps DateTimePicker; footer shows a live preview and Apply.
// The integrator pauses time while this dialog is open and resumes on close.

import { createSignal, type JSX } from "solid-js";
import type { TimeFormat } from "../../state/types";
import { formatClockShort, formatDateLong } from "../../utils/calendar";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { WarnIcon } from "../ui/icon/glyphs/warn";
import { DateTimePicker } from "./DateTimePicker";
import { Note } from "../ui/Note";
import styles from "./DateTimeDialog.module.scss";

type DateTimeDialogProps = {
  valueSec: number;
  timeFormat: TimeFormat;
  onApply: (sec: number) => void;
  onClose: () => void;
};

export function DateTimeDialog(props: DateTimeDialogProps): JSX.Element {
  const [sec, setSec] = createSignal(props.valueSec);

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        title="Set date & time"
        onClose={() => props.onClose()}
        footer={
          <>
            <div class={styles.meta}>
              → {formatDateLong(sec())} · {formatClockShort(sec(), props.timeFormat)}
            </div>
            <Button kind="primary" onClick={() => props.onApply(sec())}>
              Apply
            </Button>
          </>
        }
      >
        <DateTimePicker
          valueSec={sec()}
          onChange={setSec}
          timeFormat={props.timeFormat}
          todaySec={props.valueSec}
        />
        <Note icon={WarnIcon}>
          Time is paused while this dialog is open; it resumes on close.
        </Note>
      </Card>
    </Modal>
  );
}
