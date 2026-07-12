import { createEffect, createSignal, onCleanup } from "solid-js";

export type HoverTooltip = {
  visible: () => boolean;
  arm: () => void;
  hide: () => void;
};

export function createHoverTooltip(delayMs: number, suppressed: () => boolean): HoverTooltip {
  const [visible, setVisible] = createSignal(false);
  let timer: number | undefined;

  const hide = (): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }

    setVisible(false);
  };

  const arm = (): void => {
    if (suppressed()) return;
    if (timer !== undefined) clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = undefined;
      if (!suppressed()) setVisible(true);
    }, delayMs);
  };

  createEffect(() => {
    if (suppressed()) hide();
  });

  onCleanup(() => {
    if (timer !== undefined) clearTimeout(timer);
  });

  return { visible, arm, hide };
}
