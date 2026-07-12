// WorldsDialog — "Your worlds" list (design/project/final-ui.jsx:301-350).
// Live time/date meta per row, ACTIVE badge, edit pencil,
// two-step inline delete confirm (auto-reverts after 4 s), last world
// undeletable, footer "+ Add a world".

import { createSignal, For, onCleanup, Show, type JSX } from "solid-js";
import type { TimeFormat, World } from "../../state/types";
import { FP } from "../../styles/tokens";
import { formatClockShort, formatDateLong } from "../../utils/calendar";
import { generateWorldName } from "../../utils/generateWorldName";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { IconBtn } from "../ui/IconBtn";
import { Input } from "../ui/Input";
import { Icon } from "../ui/icons";
import styles from "./WorldsDialog.module.scss";

type EditState = { kind: "edit"; id: string } | { kind: "create" } | null;

export function WorldsDialog(props: {
  worlds: () => World[];
  activeId: () => string;
  liveSecOf: (world: World) => number;
  timeFormat: () => TimeFormat;
  onSwitch: (id: string) => void;
  onRename: (id: string, name: string) => boolean;
  onCreate: (name: string) => boolean;
  onDelete: (id: string) => void;
  onClose: () => void;
}): JSX.Element {
  // Two-step delete confirm: id of the row currently asking "Delete?".
  const [confirming, setConfirming] = createSignal<string | null>(null);
  let revertTimer: number | undefined;
  const clearRevert = () => {
    if (revertTimer !== undefined) {
      clearTimeout(revertTimer);
      revertTimer = undefined;
    }
  };
  const startConfirm = (id: string) => {
    clearRevert();
    setConfirming(id);
    revertTimer = window.setTimeout(() => setConfirming(null), 4000);
  };
  const stopConfirm = () => {
    clearRevert();
    setConfirming(null);
  };
  onCleanup(clearRevert);

  const lastWorld = () => props.worlds().length === 1;

  const [edit, setEdit] = createSignal<EditState>(null);
  const [draftName, setDraftName] = createSignal("");

  const startEdit = (id: string, name: string) => {
    stopConfirm();
    setDraftName(name);
    setEdit({ kind: "edit", id });
  };
  const startCreate = () => {
    stopConfirm();
    setDraftName("");
    setEdit({ kind: "create" });
  };
  const cancelEdit = () => {
    setEdit(null);
    setDraftName("");
  };
  const commitEdit = () => {
    const editState = edit();
    if (!editState) return;
    const ok =
      editState.kind === "create"
        ? props.onCreate(draftName())
        : props.onRename(editState.id, draftName());
    if (ok) cancelEdit();
  };

  const editor = () => (
    <div class={styles.editor}>
      <div
        class={styles.editorRow}
        onKeyDown={(event) => {
          if (event.key === "Enter") commitEdit();
          if (event.key === "Escape") cancelEdit();
        }}
      >
        <div class={styles.grow}>
          <Input value={draftName()} onInput={setDraftName} placeholder="World name" autofocus />
        </div>
        <button
          type="button"
          title="Roll a random name"
          aria-label="Roll a random name"
          onClick={() => setDraftName(generateWorldName())}
          class={styles.diceBtn}
        >
          <Icon kind="dice" color={FP.primaryDeep} size={16} />
        </button>
        <Button kind="ghost" small onClick={cancelEdit}>
          Cancel
        </Button>
        <Button kind="primary" small onClick={commitEdit}>
          Save
        </Button>
      </div>
      <div class={styles.note}>
        <Icon kind="dice" color={FP.subSoft} size={12} />
        <Show
          when={edit()?.kind === "create"}
          fallback="Roll the dice for a random name."
        >
          Roll the dice for a random name. Date &amp; time are set from the header's date pill.
        </Show>
      </div>
    </div>
  );

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        width={460}
        title="Your worlds"
        onClose={() => props.onClose()}
        footer={
          <Button kind="primary" wide onClick={startCreate}>
            + Add a world
          </Button>
        }
      >
        <div class={styles.list}>
          <For each={props.worlds()}>
            {(world) => {
              const active = () => world.id === props.activeId();
              const editing = () => {
                const editState = edit();
                return editState?.kind === "edit" && editState.id === world.id;
              };
              return (
                <div
                  onClick={() => {
                    if (!editing()) props.onSwitch(world.id);
                  }}
                  class={styles.row}
                  classList={{ [styles.active]: active(), [styles.editing]: editing() }}
                >
                  <div class={styles.avatar} classList={{ [styles.active]: active() }}>
                    <Icon kind="globe" color={FP.primary} size={18} />
                  </div>
                  <Show when={!editing()} fallback={<div onClick={(event) => event.stopPropagation()} class={styles.grow}>{editor()}</div>}>
                  <div class={styles.info}>
                    <div class={styles.nameRow}>
                      <span class={styles.name}>{world.name}</span>
                      <Show when={active()}>
                        <span class={styles.badge}>active</span>
                      </Show>
                    </div>
                    <div class={styles.meta}>
                      {formatClockShort(props.liveSecOf(world), props.timeFormat())} ·{" "}
                      {formatDateLong(props.liveSecOf(world))}
                    </div>
                  </div>
                  <div
                    onClick={(event) => event.stopPropagation()}
                    class={styles.actions}
                    classList={{ [styles.confirming]: confirming() === world.id }}
                  >
                    <Show
                      when={confirming() === world.id}
                      fallback={
                        <>
                          <IconBtn kind="pencil" title="Edit world" onClick={() => startEdit(world.id, world.name)} />
                          <div class={styles.trashWrap} classList={{ [styles.disabled]: lastWorld() }}>
                            <IconBtn
                              kind="trash"
                              color={FP.coralInk}
                              title="Delete world"
                              onClick={() => {
                                if (!lastWorld()) startConfirm(world.id);
                              }}
                            />
                          </div>
                        </>
                      }
                    >
                      <Button
                        kind="danger"
                        small
                        onClick={() => {
                          stopConfirm();
                          props.onDelete(world.id);
                        }}
                      >
                        Delete?
                      </Button>
                      <Button kind="ghost" small onClick={stopConfirm}>
                        Cancel
                      </Button>
                    </Show>
                  </div>
                  </Show>
                </div>
              );
            }}
          </For>
          <Show when={edit()?.kind === "create"}>
            <div class={styles.createRow}>
              <div class={styles.avatar}>
                <Icon kind="globe" color={FP.primary} size={18} />
              </div>
              {editor()}
            </div>
          </Show>
        </div>
        <div class={styles.note}>
          <Icon kind="warn" color={FP.subSoft} size={12} />
          The last remaining world can't be deleted.
        </div>
      </Card>
    </Modal>
  );
}
