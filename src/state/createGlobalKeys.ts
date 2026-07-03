import { onCleanup } from "solid-js";

type GlobalKeysConfig = {
  anyModalOpen: () => boolean;
  togglePlay: () => void;
  setStepsVisible: (visible: boolean) => void;
  persistNow: () => void;
};

export function createGlobalKeys(config: GlobalKeysConfig): void {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Meta" || event.key === "Control") {
      if (!config.anyModalOpen()) config.setStepsVisible(true);
      return;
    }
    if (event.code === "Space") {
      if (event.repeat) return; // holding Space must not rapid-toggle
      if (config.anyModalOpen()) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      )
        return;
      event.preventDefault();
      config.togglePlay();
    }
  };
  const onKeyUp = (event: KeyboardEvent) => {
    if (event.key === "Meta" || event.key === "Control") config.setStepsVisible(false);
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
