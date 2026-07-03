// WorldsDialog — "Your worlds" list (design/project/final-ui.jsx:301-350,
// spec §4.2, §4.7.1). Live time/date meta per row, ACTIVE badge, edit pencil,
// two-step inline delete confirm (auto-reverts after 4 s), last world
// undeletable, footer "+ Add a world".

import { createSignal, For, onCleanup, Show, type JSX } from "solid-js";
import type { TimeFormat, World } from "../../state/types";
import { FP } from "../../styles/tokens";
import { formatClockShort, formatDateLong } from "../../lib/calendar";
import { randomWorldName } from "../../lib/names";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { IconBtn } from "../ui/IconBtn";
import { Input } from "../ui/Input";
import { Icon } from "../ui/icons";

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
    <div style={{ flex: "1", display: "flex", "flex-direction": "column", gap: "8px" }}>
      <div
        style={{ display: "flex", gap: "8px", "align-items": "center" }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commitEdit();
          if (event.key === "Escape") cancelEdit();
        }}
      >
        <div style={{ flex: "1" }}>
          <Input value={draftName()} onInput={setDraftName} placeholder="World name" autofocus />
        </div>
        <button
          type="button"
          title="Roll a random name"
          aria-label="Roll a random name"
          onClick={() => setDraftName(randomWorldName())}
          style={{
            width: "40px",
            height: "40px",
            "border-radius": "12px",
            background: FP.chip,
            "flex-shrink": "0",
            display: "flex",
            "align-items": "center",
            "justify-content": "center",
          }}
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
        <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}>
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
                  style={{
                    display: "flex",
                    "align-items": "center",
                    gap: "12px",
                    padding: "12px 14px",
                    "border-radius": "16px",
                    background: active() ? FP.chip : "transparent",
                    border: active() ? `1.5px solid ${FP.primary}` : "1.5px solid transparent",
                    cursor: editing() ? "default" : "pointer",
                  }}
                >
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      "border-radius": "50%",
                      background: active() ? "#FFFFFF" : FP.chip,
                      display: "flex",
                      "align-items": "center",
                      "justify-content": "center",
                      "flex-shrink": "0",
                    }}
                  >
                    <Icon kind="globe" color={FP.primary} size={18} />
                  </div>
                  <Show when={!editing()} fallback={<div onClick={(event) => event.stopPropagation()} style={{ flex: "1" }}>{editor()}</div>}>
                  <div style={{ flex: "1", "min-width": "0" }}>
                    <div style={{ display: "flex", "align-items": "center", gap: "8px" }}>
                      <span style={{ "font-size": "14.5px", "font-weight": "600", color: FP.ink }}>
                        {world.name}
                      </span>
                      <Show when={active()}>
                        <span
                          style={{
                            "font-size": "10px",
                            "font-weight": "700",
                            "letter-spacing": "0.6px",
                            "text-transform": "uppercase",
                            background: FP.yellow,
                            color: FP.yellowInk,
                            "border-radius": "999px",
                            padding: "2px 8px",
                          }}
                        >
                          active
                        </span>
                      </Show>
                    </div>
                    <div style={{ "font-size": "12px", color: FP.sub, "margin-top": "2px" }}>
                      {formatClockShort(props.liveSecOf(world), props.timeFormat())} ·{" "}
                      {formatDateLong(props.liveSecOf(world))}
                    </div>
                  </div>
                  <div
                    onClick={(event) => event.stopPropagation()}
                    style={{
                      display: "flex",
                      "align-items": "center",
                      gap: confirming() === world.id ? "8px" : "12px",
                      "flex-shrink": "0",
                    }}
                  >
                    <Show
                      when={confirming() === world.id}
                      fallback={
                        <>
                          <IconBtn kind="pencil" title="Edit world" onClick={() => startEdit(world.id, world.name)} />
                          <div style={{ opacity: lastWorld() ? "0.4" : "1" }}>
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
            <div
              style={{
                display: "flex",
                "align-items": "center",
                gap: "12px",
                padding: "12px 14px",
                "border-radius": "16px",
                border: `1.5px dashed ${FP.primary}`,
              }}
            >
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  "border-radius": "50%",
                  background: FP.chip,
                  display: "flex",
                  "align-items": "center",
                  "justify-content": "center",
                  "flex-shrink": "0",
                }}
              >
                <Icon kind="globe" color={FP.primary} size={18} />
              </div>
              {editor()}
            </div>
          </Show>
        </div>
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
          The last remaining world can't be deleted.
        </div>
      </Card>
    </Modal>
  );
}
