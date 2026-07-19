import { onCleanup } from "solid-js";
import { clocksStore } from "./clocksStore";
import { uiStore } from "./uiStore";

type GlobalKeysConfig = {
  anyModalOpen: () => boolean;
};

const EDITABLE_TAGS = ["INPUT", "TEXTAREA", "SELECT"];

function isModifierKey(event: KeyboardEvent): boolean {
  return event.key === "Meta" || event.key === "Control";
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;

  return EDITABLE_TAGS.includes(target.tagName) || target.isContentEditable;
}

export function createGlobalKeys(config: GlobalKeysConfig): void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (isModifierKey(event) && !config.anyModalOpen()) {
      uiStore.setStepsVisible(true);

      return;
    }

    const isSuppressed = event.repeat || config.anyModalOpen() || isEditableTarget(event.target);

    if (event.code === "Space" && !isSuppressed) {
      event.preventDefault();
      clocksStore.toggleRunning();
    }
  };

  const onKeyUp = (event: KeyboardEvent) => {
    if (isModifierKey(event)) uiStore.setStepsVisible(false);
  };

  const onWindowBlur = () => uiStore.setStepsVisible(false);

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  onCleanup(() => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
  });
}
