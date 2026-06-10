// WorldsDialog — "Your worlds" list (design/project/final-ui.jsx:301-350,
// spec §4.2, §4.7.1). Live time/date meta per row, ACTIVE badge, edit pencil,
// two-step inline delete confirm (auto-reverts after 4 s), last world
// undeletable, footer "+ Add a world".

import { createSignal, For, onCleanup, Show, type JSX } from "solid-js";
import type { TimeFormat, World } from "../../state/types";
import { FP } from "../../styles/tokens";
import { formatClockShort, formatDateLong } from "../../lib/calendar";
import { Modal } from "../ui/Modal";
import { Card } from "../ui/Card";
import { Button } from "../ui/Button";
import { IconBtn } from "../ui/IconBtn";
import { Icon } from "../ui/icons";

export function WorldsDialog(props: {
  worlds: () => World[];
  activeId: () => string;
  liveSecOf: (w: World) => number;
  timeFormat: () => TimeFormat;
  onSwitch: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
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

  return (
    <Modal onClose={() => props.onClose()}>
      <Card
        width={460}
        title="Your worlds"
        onClose={() => props.onClose()}
        footer={
          <Button kind="primary" wide onClick={() => props.onAdd()}>
            + Add a world
          </Button>
        }
      >
        <div style={{ display: "flex", "flex-direction": "column", gap: "6px" }}>
          <For each={props.worlds()}>
            {(w) => {
              const active = () => w.id === props.activeId();
              return (
                <div
                  onClick={() => props.onSwitch(w.id)}
                  style={{
                    display: "flex",
                    "align-items": "center",
                    gap: "12px",
                    padding: "12px 14px",
                    "border-radius": "16px",
                    background: active() ? FP.chip : "transparent",
                    border: active() ? `1.5px solid ${FP.primary}` : "1.5px solid transparent",
                    cursor: "pointer",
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
                  <div style={{ flex: "1", "min-width": "0" }}>
                    <div style={{ display: "flex", "align-items": "center", gap: "8px" }}>
                      <span style={{ "font-size": "14.5px", "font-weight": "600", color: FP.ink }}>
                        {w.name}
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
                      {formatClockShort(props.liveSecOf(w), props.timeFormat())} ·{" "}
                      {formatDateLong(props.liveSecOf(w))}
                    </div>
                  </div>
                  <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                      display: "flex",
                      "align-items": "center",
                      gap: confirming() === w.id ? "8px" : "12px",
                      "flex-shrink": "0",
                    }}
                  >
                    <Show
                      when={confirming() === w.id}
                      fallback={
                        <>
                          <IconBtn kind="pencil" title="Edit world" onClick={() => props.onEdit(w.id)} />
                          <div style={{ opacity: lastWorld() ? "0.4" : "1" }}>
                            <IconBtn
                              kind="trash"
                              color={FP.coralInk}
                              title="Delete world"
                              onClick={() => {
                                if (!lastWorld()) startConfirm(w.id);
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
                          props.onDelete(w.id);
                        }}
                      >
                        Delete?
                      </Button>
                      <Button kind="ghost" small onClick={stopConfirm}>
                        Cancel
                      </Button>
                    </Show>
                  </div>
                </div>
              );
            }}
          </For>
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
