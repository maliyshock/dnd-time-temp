// DateTimeDialog — "Set date & time" (design/project/final-ui.jsx:380-426,
// spec §4.7.1). Wraps DateTimePicker; footer shows a live preview and Apply.
// The integrator pauses time while this dialog is open and resumes on close.

import { createSignal, type JSX } from "solid-js";
import type { TimeFormat } from "../../state/types";
import { FP } from "../../styles/tokens";
import { formatClockShort, formatDateLong } from "../../lib/calendar";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Icon } from "../ui/icons";
import { DateTimePicker } from "./DateTimePicker";

export function DateTimeDialog(props: {
  valueSec: number;
  timeFormat: TimeFormat;
  onApply: (sec: number) => void;
  onClose: () => void;
}): JSX.Element {
  const [sec, setSec] = createSignal(props.valueSec);

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        width={420}
        title="Set date & time"
        onClose={() => props.onClose()}
        footer={
          <>
            <div style={{ flex: "1", "font-size": "12.5px", color: FP.sub, "font-weight": "600" }}>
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
        <div
          style={{
            display: "flex",
            "align-items": "center",
            gap: "6px",
            "font-size": "11.5px",
            color: FP.subSoft,
          }}
        >
          <Icon kind="warn" color={FP.subSoft} size={12} />
          Time is paused while this dialog is open; it resumes on close.
        </div>
      </Card>
    </Modal>
  );
}
