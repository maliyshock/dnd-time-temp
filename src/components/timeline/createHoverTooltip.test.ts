import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createRoot, createSignal } from "solid-js";
import { createHoverTooltip } from "./createHoverTooltip";

const DELAY = 450;

function mount(delayMs: number, suppressed: () => boolean) {
  let dispose = () => {};
  let tooltip!: ReturnType<typeof createHoverTooltip>;

  createRoot((disposeRoot) => {
    dispose = disposeRoot;
    tooltip = createHoverTooltip(delayMs, suppressed);
  });
  
return { tooltip, dispose };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("window", {
    get setTimeout() {
      return globalThis.setTimeout;
    },
    get clearTimeout() {
      return globalThis.clearTimeout;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("createHoverTooltip", () => {
  it("stays hidden until the delay elapses, then shows", () => {
    const { tooltip } = mount(DELAY, () => false);

    tooltip.arm();
    expect(tooltip.visible()).toBe(false);
    vi.advanceTimersByTime(DELAY - 1);
    expect(tooltip.visible()).toBe(false);
    vi.advanceTimersByTime(1);
    expect(tooltip.visible()).toBe(true);
  });

  it("never arms while suppressed", () => {
    const { tooltip } = mount(DELAY, () => true);

    tooltip.arm();
    vi.advanceTimersByTime(DELAY);
    expect(tooltip.visible()).toBe(false);
  });

  it("does not show if it becomes suppressed during the delay", () => {
    const [suppressed, setSuppressed] = createSignal(false);
    const { tooltip } = mount(DELAY, suppressed);

    tooltip.arm();
    vi.advanceTimersByTime(DELAY - 1);
    setSuppressed(true);
    vi.advanceTimersByTime(1);
    expect(tooltip.visible()).toBe(false);
  });

  it("hide() cancels a pending timer", () => {
    const { tooltip } = mount(DELAY, () => false);

    tooltip.arm();
    tooltip.hide();
    vi.advanceTimersByTime(DELAY);
    expect(tooltip.visible()).toBe(false);
  });

  it("auto-hides once visible when suppression turns on", () => {
    const [suppressed, setSuppressed] = createSignal(false);
    const { tooltip } = mount(DELAY, suppressed);

    tooltip.arm();
    vi.advanceTimersByTime(DELAY);
    expect(tooltip.visible()).toBe(true);
    setSuppressed(true);
    expect(tooltip.visible()).toBe(false);
  });

  it("clears a pending timer on dispose", () => {
    const [visibleAfterDispose, setProbe] = createSignal(false);
    const { tooltip, dispose } = mount(DELAY, () => false);

    tooltip.arm();
    dispose();
    vi.advanceTimersByTime(DELAY);
    setProbe(tooltip.visible());
    expect(visibleAfterDispose()).toBe(false);
  });
});
