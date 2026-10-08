import { createSignal, Show, type JSX, For } from "solid-js";
import type { Track, TrackIcon } from "../../state/types";
import { FP } from "../../styles/tokens";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { IconBtn } from "../ui/IconBtn";
import { Input, Label } from "../ui/Input";
import { WarnIcon } from "../ui/icon/glyphs/warn";
import { TRACK_ICONS, TRACK_ICON_KINDS } from "../ui/icon/trackIcons";
import { Note } from "../ui/Note";
import { pluralize } from "../../utils/pluralize";
import { TrackDeleteControl } from "./TrackDeleteControl";
import styles from "./TrackDialog.module.scss";

type TrackDialogProps = {
  mode: "create" | "edit";
  initial: Track;
  eventCount: number;
  onSave: (track: Track) => void;
  /** Returns false when the store refused (last track) — dialog stays open. */
  onDelete?: (id: string) => boolean;
  onClose: () => void;
};

export function TrackDialog(props: TrackDialogProps): JSX.Element {
  const [name, setName] = createSignal(props.initial.name);
  const [icon, setIcon] = createSignal<TrackIcon | null>(props.initial.icon);
  const [nameError, setNameError] = createSignal<string | undefined>(undefined);

  const isEdit = (): boolean => props.mode === "edit";

  const submit = (): void => {
    if (name().trim() === "") {
      setNameError("Track name can't be empty");

      return;
    }

    props.onSave({ id: props.initial.id, name: name().trim(), icon: icon() });
    props.onClose();
  };

  const iconChip = (kind: TrackIcon | null): JSX.Element => (
    <IconBtn square selected={icon() === kind} title={kind ?? "No icon"} onClick={() => setIcon(kind)}>
      <Show when={kind} fallback={<span class={styles.iconChipDash} />}>
        {iconKind => {
          const Glyph = TRACK_ICONS[iconKind()];

          return <Glyph color={FP.primary} size="medium" />;
        }}
      </Show>
    </IconBtn>
  );

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        title={isEdit() ? "Edit track" : "New track"}
        onClose={() => props.onClose()}
        footer={
          <>
            <Show when={isEdit() && props.onDelete}>
              <TrackDeleteControl id={props.initial.id} eventCount={props.eventCount} onDelete={props.onDelete!} onClose={props.onClose} />
            </Show>
            <div class={styles.spacer} />
            <Button kind="ghost" onClick={() => props.onClose()}>
              Cancel
            </Button>
            <Button kind="primary" onClick={submit}>
              {isEdit() ? "Save" : "Add track"}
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
            onInput={value => {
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
            <For each={TRACK_ICON_KINDS}>{kind => iconChip(kind)}</For>
          </div>
        </div>
        <Show when={isEdit() && props.eventCount > 0}>
          <Note icon={WarnIcon}>Deleting this track also deletes its {pluralize(props.eventCount, "event")}.</Note>
        </Show>
      </Card>
    </Modal>
  );
}
