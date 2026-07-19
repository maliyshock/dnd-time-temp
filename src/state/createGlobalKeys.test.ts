import { describe, it, expect, vi, beforeEach, afterEach, afterAll } from "vitest";
import { createRoot } from "solid-js";
import { createGlobalKeys } from "./createGlobalKeys";
import { clocksStore } from "./clocksStore";
import { uiStore } from "./uiStore";

class FakeElement {
  tagName: string;
  isContentEditable: boolean;
  constructor(tagName: string, isContentEditable = false) {
    this.tagName = tagName;
    this.isContentEditable = isContentEditable;
  }
}

type Handler = (event: unknown) => void;

function eventBus() {
  const handlers = new Map<string, Set<Handler>>();

  
return {
    addEventListener(type: string, handler: Handler) {
      const forType = handlers.get(type) ?? new Set<Handler>();

      forType.add(handler);
      handlers.set(type, forType);
    },
    removeEventListener(type: string, handler: Handler) {
      handlers.get(type)?.delete(handler);
    },
    dispatch(type: string, event: unknown = {}) {
      for (const handler of [...(handlers.get(type) ?? [])]) handler(event);
    },
    listenerCount(type: string) {
      return handlers.get(type)?.size ?? 0;
    },
  };
}

function keyEvent(over: Record<string, unknown> = {}) {
  return { key: "", code: "", repeat: false, target: null, preventDefault: vi.fn(), ...over };
}

function makeConfig(over: Partial<Parameters<typeof createGlobalKeys>[0]> = {}) {
  return {
    anyModalOpen: vi.fn(() => false),
    ...over,
  };
}

/** Space is wired straight to the clocks singleton, so assertions read its real state. */
function runningFlippedBy(action: () => void): boolean {
  const runningBefore = clocksStore.running();

  action();

  return clocksStore.running() !== runningBefore;
}

let windowBus: ReturnType<typeof eventBus>;

function mount(config: ReturnType<typeof makeConfig>) {
  let dispose = () => {};

  createRoot((disposeRoot) => {
    dispose = disposeRoot;
    createGlobalKeys(config);
  });
  
return dispose;
}

beforeEach(() => {
  windowBus = eventBus();
  vi.stubGlobal("window", windowBus);
  vi.stubGlobal("HTMLElement", FakeElement);
  uiStore.setStepsVisible(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(() => {
  clocksStore.dispose();
});

describe("createGlobalKeys keydown", () => {
  it("shows steps while a modifier is held and no modal is open", () => {
    mount(makeConfig());
    windowBus.dispatch("keydown", keyEvent({ key: "Meta" }));
    expect(uiStore.stepsVisible()).toBe(true);
  });

  it("ignores the modifier while a modal is open", () => {
    mount(makeConfig({ anyModalOpen: vi.fn(() => true) }));
    windowBus.dispatch("keydown", keyEvent({ key: "Control" }));
    expect(uiStore.stepsVisible()).toBe(false);
  });

  it("toggles the clock and prevents default on Space over the timeline", () => {
    mount(makeConfig());
    const event = keyEvent({ code: "Space" });

    expect(runningFlippedBy(() => windowBus.dispatch("keydown", event))).toBe(true);
    expect(event.preventDefault).toHaveBeenCalledOnce();
  });

  it("does nothing for keys other than Space or a modifier", () => {
    mount(makeConfig());
    expect(runningFlippedBy(() => windowBus.dispatch("keydown", keyEvent({ code: "KeyA" })))).toBe(false);
    expect(uiStore.stepsVisible()).toBe(false);
  });

  it("ignores auto-repeated Space so holding it does not rapid-toggle", () => {
    mount(makeConfig());
    expect(runningFlippedBy(() => windowBus.dispatch("keydown", keyEvent({ code: "Space", repeat: true })))).toBe(false);
  });

  it("ignores Space while a modal is open", () => {
    mount(makeConfig({ anyModalOpen: vi.fn(() => true) }));
    expect(runningFlippedBy(() => windowBus.dispatch("keydown", keyEvent({ code: "Space" })))).toBe(false);
  });

  it("ignores Space typed into an editable field", () => {
    mount(makeConfig());
    expect(runningFlippedBy(() => windowBus.dispatch("keydown", keyEvent({ code: "Space", target: new FakeElement("INPUT") })))).toBe(false);
  });

  it("ignores Space inside a contentEditable element", () => {
    mount(makeConfig());
    const target = new FakeElement("DIV", true);

    expect(runningFlippedBy(() => windowBus.dispatch("keydown", keyEvent({ code: "Space", target })))).toBe(false);
  });
});

describe("createGlobalKeys other listeners", () => {
  it("hides steps on modifier keyup", () => {
    uiStore.setStepsVisible(true);
    mount(makeConfig());
    windowBus.dispatch("keyup", keyEvent({ key: "Meta" }));
    expect(uiStore.stepsVisible()).toBe(false);
  });

  it("hides steps on window blur", () => {
    uiStore.setStepsVisible(true);
    mount(makeConfig());
    windowBus.dispatch("blur");
    expect(uiStore.stepsVisible()).toBe(false);
  });
});

describe("createGlobalKeys cleanup", () => {
  it("removes every listener on dispose", () => {
    const dispose = mount(makeConfig());

    dispose();
    expect(runningFlippedBy(() => windowBus.dispatch("keydown", keyEvent({ code: "Space" })))).toBe(false);
    expect(windowBus.listenerCount("keydown")).toBe(0);
    expect(windowBus.listenerCount("keyup")).toBe(0);
    expect(windowBus.listenerCount("blur")).toBe(0);
  });
});
