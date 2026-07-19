import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRoot, createSignal } from "solid-js";
import type { AppStore } from "./store";
import type { ClocksStore } from "./clocksStore";

type Harness = {
  clocksStore: ClocksStore;
  setActiveDialog: (dialog: string | null) => void;
};

type Disposables = {
  clocksStore: ClocksStore;
  store: AppStore;
  disposeRoot: () => void;
};

let current: Disposables | null = null;

/**
 * The singletons bind to each other at import time, so every test re-imports
 * the module graph — same approach as clocksStore.test.ts.
 */
async function setup(): Promise<Harness> {
  vi.resetModules();
  const { store } = await import("./appStore");
  const { clocksStore } = await import("./clocksStore");
  const { createModalPause } = await import("./createModalPause");

  const [activeDialog, setActiveDialog] = createSignal<string | null>(null);
  const disposeRoot = createRoot(dispose => {
    createModalPause({ anyModalOpen: () => activeDialog() !== null });

    return dispose;
  });

  current = { clocksStore, store, disposeRoot };

  return { clocksStore, setActiveDialog };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1_000_000);
});

afterEach(() => {
  current?.disposeRoot();
  current?.clocksStore.dispose();
  current?.store.dispose();
  current = null;
  vi.useRealTimers();
});

describe("createModalPause", () => {
  it("opening a modal pauses a running clock", async () => {
    const { clocksStore, setActiveDialog } = await setup();

    expect(clocksStore.running()).toBe(true);
    setActiveDialog("settings");
    expect(clocksStore.running()).toBe(false);
  });

  it("closing the modal resumes the clock", async () => {
    const { clocksStore, setActiveDialog } = await setup();

    setActiveDialog("settings");
    setActiveDialog(null);
    expect(clocksStore.running()).toBe(true);
  });

  it("does not resume when time was already paused before the modal opened", async () => {
    const { clocksStore, setActiveDialog } = await setup();

    clocksStore.pause();
    setActiveDialog("settings");
    setActiveDialog(null);
    expect(clocksStore.running()).toBe(false);
  });

  it("switching between dialogs keeps the remembered pre-modal state", async () => {
    const { clocksStore, setActiveDialog } = await setup();

    setActiveDialog("event");
    setActiveDialog("settings");
    setActiveDialog(null);
    expect(clocksStore.running()).toBe(true);
  });

  it("playing manually inside a modal is not overridden on close", async () => {
    const { clocksStore, setActiveDialog } = await setup();

    clocksStore.pause();
    setActiveDialog("settings");
    clocksStore.play();
    setActiveDialog(null);
    expect(clocksStore.running()).toBe(true);
  });
});
