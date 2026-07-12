// TrackDialog — create/edit a timeline track (name + optional icon).
// Track management is an approved scope addition (user decision 2026-06-11):
// the spec defines tracks (name + optional icon) but no CRUD UI, so
// this stays in the established dialog language (Card + Modal + ui kit).

import { createSignal, Show, type JSX, For } from "solid-js";
import type { Track, TrackIcon } from "../../state/types";
import { FP } from "../../styles/tokens";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input, Label } from "../ui/Input";
import { TrashIcon } from "../ui/icon/glyphs/trash";
import { WarnIcon } from "../ui/icon/glyphs/warn";
import { TRACK_ICONS, TRACK_ICON_KINDS } from "../ui/icon/trackIcons";
import { Note } from "../ui/Note";
import styles from "./TrackDialog.module.scss";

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
        class={styles.iconChip}
        classList={{ [styles.selected]: selected() }}
      >
        <Show
          when={kind}
          fallback={<span class={styles.iconChipDash} />}
        >
          {(iconKind) => {
            const Glyph = TRACK_ICONS[iconKind()];

            
return <Glyph color={FP.primary} size="s16" />;
          }}
        </Show>
      </button>
    );
  };

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        title={props.mode === "edit" ? "Edit track" : "New track"}
        onClose={() => props.onClose()}
        footer={
          <>
            <Show when={props.mode === "edit" && props.onDelete}>
              <Show
                when={confirmingDelete()}
                fallback={
                  <Button kind="danger" small onClick={() => setConfirmingDelete(true)}>
                    <TrashIcon color={FP.coralInk} size="s14" /> Delete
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
            <div class={styles.spacer} />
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
          <div class={styles.iconGrid}>
            {iconChip(null)}
            <For each={TRACK_ICON_KINDS}>{(kind) => iconChip(kind)}</For>
          </div>
        </div>
        <Show when={props.mode === "edit" && props.eventCount > 0}>
          <Note icon={WarnIcon}>
            Deleting this track also deletes its {props.eventCount} event
            {props.eventCount === 1 ? "" : "s"}.
          </Note>
        </Show>
      </Card>
    </Modal>
  );
}
