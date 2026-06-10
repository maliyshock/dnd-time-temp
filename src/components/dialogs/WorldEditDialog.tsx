// WorldEditDialog — create/rename a world (design/project/final-ui.jsx:352-378,
// spec §4.2). Name input + dice button (random name). onSave returns false when
// the store rejected the name (empty/duplicate → toast); the dialog stays open.

import { createSignal, type JSX } from "solid-js";
import { FP } from "../../styles/tokens";
import { randomWorldName } from "../../lib/names";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Icon } from "../ui/icons";

export function WorldEditDialog(props: {
  mode: "create" | "edit";
  initialName: string;
  onSave: (name: string) => boolean;
  onClose: () => void;
}): JSX.Element {
  const [name, setName] = createSignal(props.initialName);

  const submit = () => {
    if (props.onSave(name())) props.onClose();
  };

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        width={400}
        title={props.mode === "edit" ? "Edit world" : "New world"}
        onClose={() => props.onClose()}
        footer={
          <>
            <div style={{ flex: "1" }} />
            <Button kind="ghost" onClick={() => props.onClose()}>
              Cancel
            </Button>
            <Button kind="primary" onClick={submit}>
              Save
            </Button>
          </>
        }
      >
        <div
          style={{ display: "flex", gap: "8px", "align-items": "flex-end" }}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
        >
          <div style={{ flex: "1" }}>
            <Input label="World name" value={name()} onInput={setName} autofocus />
          </div>
          <button
            type="button"
            title="Roll a random name"
            aria-label="Roll a random name"
            onClick={() => setName(randomWorldName())}
            style={{
              width: "42px",
              height: "41px",
              "border-radius": "12px",
              background: FP.chip,
              "flex-shrink": "0",
              display: "flex",
              "align-items": "center",
              "justify-content": "center",
            }}
          >
            <Icon kind="dice" color={FP.primaryDeep} size={18} />
          </button>
        </div>
        <div
          style={{
            "font-size": "11.5px",
            color: FP.subSoft,
            display: "flex",
            gap: "6px",
            "align-items": "center",
          }}
        >
          <Icon kind="dice" color={FP.subSoft} size={12} />
          Roll the dice for a random name. Date &amp; time are set from the header's date pill.
        </div>
      </Card>
    </Modal>
  );
}
