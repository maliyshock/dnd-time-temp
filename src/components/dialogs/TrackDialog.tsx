// TrackDialog — create/edit a timeline track (name + optional icon).
// Track management is an approved scope addition (user decision 2026-06-11):
// the spec defines tracks (§4.3.1: name + optional icon) but no CRUD UI, so
// this stays in the established dialog language (Card + Modal + ui kit).

import { createSignal, Show, type JSX } from "solid-js";
import type { Track, TrackIcon } from "../../state/types";
import { FP } from "../../styles/tokens";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input, Label } from "../ui/Input";
import { Icon } from "../ui/icons";

const ICON_OPTIONS: TrackIcon[] = ["compass", "scroll", "swords", "cake", "globe", "calendar"];

export function TrackDialog(props: {
  mode: "create" | "edit";
  initial: Track;
  /** Events currently on this track (shown in the delete confirmation). */
  eventCount: number;
  onSave: (track: Track) => void;
  /** Returns false when the store refused (last track) — dialog stays open. */
  onDelete?: (id: string) => boolean;
  onClose: () => void;
}): JSX.Element {
  const [name, setName] = createSignal(props.initial.name);
  const [icon, setIcon] = createSignal<TrackIcon | null>(props.initial.icon);
  const [nameError, setNameError] = createSignal<string | undefined>(undefined);
  const [confirmingDelete, setConfirmingDelete] = createSignal(false);

  const submit = (): void => {
    if (name().trim() === "") {
      setNameError("Track name can't be empty");
      return;
    }
    props.onSave({ id: props.initial.id, name: name().trim(), icon: icon() });
    props.onClose();
  };

  const iconChip = (kind: TrackIcon | null): JSX.Element => {
    const selected = () => icon() === kind;
    return (
      <button
        type="button"
        title={kind ?? "No icon"}
        onClick={() => setIcon(kind)}
        style={{
          width: "34px",
          height: "34px",
          "border-radius": "10px",
          background: FP.chip,
          display: "flex",
          "align-items": "center",
          "justify-content": "center",
          outline: selected() ? `2.5px solid ${FP.primaryDeep}` : "none",
          "outline-offset": "2px",
        }}
      >
        <Show
          when={kind}
          fallback={
            <span style={{ width: "12px", height: "2px", background: FP.subSoft, "border-radius": "2px" }} />
          }
        >
          {(iconKind) => <Icon kind={iconKind()} color={FP.primary} size={16} />}
        </Show>
      </button>
    );
  };

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        width={400}
        title={props.mode === "edit" ? "Edit track" : "New track"}
        onClose={() => props.onClose()}
        footer={
          <>
            <Show when={props.mode === "edit" && props.onDelete}>
              <Show
                when={confirmingDelete()}
                fallback={
                  <Button kind="danger" small onClick={() => setConfirmingDelete(true)}>
                    <Icon kind="trash" color={FP.coralInk} size={13} /> Delete
                  </Button>
                }
              >
                <Button
                  kind="danger"
                  small
                  onClick={() => {
                    if (props.onDelete!(props.initial.id)) props.onClose();
                    else setConfirmingDelete(false);
                  }}
                >
                  Delete{props.eventCount > 0 ? ` + ${props.eventCount} event${props.eventCount === 1 ? "" : "s"}?` : "?"}
                </Button>
                <Button kind="ghost" small onClick={() => setConfirmingDelete(false)}>
                  Keep
                </Button>
              </Show>
            </Show>
            <div style={{ flex: "1" }} />
            <Button kind="ghost" onClick={() => props.onClose()}>
              Cancel
            </Button>
            <Button kind="primary" onClick={submit}>
              {props.mode === "edit" ? "Save" : "Add track"}
            </Button>
          </>
        }
      >
        <div
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === "Enter") submit();
          }}
        >
          <Input
            label="Track name"
            value={name()}
            onInput={(value) => {
              setName(value);
              if (value.trim() !== "") setNameError(undefined);
            }}
            placeholder="e.g. Rumors & Omens"
            error={nameError()}
            autofocus
          />
        </div>
        <div>
          <Label>Icon</Label>
          <div style={{ display: "flex", gap: "7px", "flex-wrap": "wrap" }}>
            {iconChip(null)}
            {ICON_OPTIONS.map((kind) => iconChip(kind))}
          </div>
        </div>
        <Show when={props.mode === "edit" && props.eventCount > 0}>
          <div
            style={{
              display: "flex",
              "align-items": "center",
              gap: "6px",
              "font-size": "11.5px",
              color: FP.subSoft,
              "font-family": FP.font,
            }}
          >
            <Icon kind="warn" color={FP.subSoft} size={12} />
            Deleting this track also deletes its {props.eventCount} event
            {props.eventCount === 1 ? "" : "s"}.
          </div>
        </Show>
      </Card>
    </Modal>
  );
}
