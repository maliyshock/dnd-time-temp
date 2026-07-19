import { createEffect, createMemo, on } from "solid-js";
import { clocksStore } from "./clocksStore";

type ModalPauseConfig = {
  anyModalOpen: () => boolean;
};

export function createModalPause(config: ModalPauseConfig): void {
  const anyModalOpen = createMemo(config.anyModalOpen);
  let resumeOnClose = false;

  createEffect(
    on(
      anyModalOpen,
      isOpen => {
        if (isOpen) {
          resumeOnClose = clocksStore.running();
          clocksStore.pause();
        } else if (resumeOnClose) {
          clocksStore.play();
        }
      },
      { defer: true },
    ),
  );
}
