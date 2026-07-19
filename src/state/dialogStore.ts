import { createSignal, type Accessor } from "solid-js";

export type DialogKind = "event" | "track" | "dateTime" | "worlds" | "settings";

export type DialogStore = {
  active: Accessor<DialogKind | null>;
  setActive: (kind: DialogKind) => void;
  clear: () => void;
};

export function createDialogStore(): DialogStore {
  const [active, setActive] = createSignal<DialogKind | null>(null);

  return {
    active,
    setActive: kind => setActive(kind),
    clear: () => setActive(null),
  };
}

export const dialogStore = createDialogStore();
