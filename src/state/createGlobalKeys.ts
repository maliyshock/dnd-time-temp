import { onCleanup } from "solid-js";

type GlobalKeysConfig = {
  anyModalOpen: () => boolean;
  togglePlay: () => void;
  setStepsVisible: (visible: boolean) => void;
  persistNow: () => void;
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
      config.setStepsVisible(true);

      return;
    }

    const isSuppressed = event.repeat || config.anyModalOpen() || isEditableTarget(event.target);

    if (event.code === "Space" && !isSuppressed) {
      event.preventDefault();
      config.togglePlay();
    }
  };

  const onKeyUp = (event: KeyboardEvent) => {
    if (isModifierKey(event)) config.setStepsVisible(false);
  };

  const onWindowBlur = () => config.setStepsVisible(false);
  const onVisibilityChange = () => {
    if (document.hidden) config.persistNow();
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onWindowBlur);
  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pagehide", config.persistNow);
  onCleanup(() => {
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("blur", onWindowBlur);
    document.removeEventListener("visibilitychange", onVisibilityChange);
    window.removeEventListener("pagehide", config.persistNow);
  });
}
