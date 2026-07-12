import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { createRoot } from "solid-js";
import { createGlobalKeys } from "./createGlobalKeys";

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
    togglePlay: vi.fn(),
    setStepsVisible: vi.fn(),
    persistNow: vi.fn(),
    ...over,
  };
}

let windowBus: ReturnType<typeof eventBus>;
let documentBus: ReturnType<typeof eventBus> & { hidden: boolean };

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
  documentBus = Object.assign(eventBus(), { hidden: false });
  vi.stubGlobal("window", windowBus);
  vi.stubGlobal("document", documentBus);
  vi.stubGlobal("HTMLElement", FakeElement);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createGlobalKeys keydown", () => {
  it("shows steps while a modifier is held and no modal is open", () => {
    const config = makeConfig();

    mount(config);
    windowBus.dispatch("keydown", keyEvent({ key: "Meta" }));
    expect(config.setStepsVisible).toHaveBeenCalledWith(true);
  });

  it("ignores the modifier while a modal is open", () => {
    const config = makeConfig({ anyModalOpen: vi.fn(() => true) });

    mount(config);
    windowBus.dispatch("keydown", keyEvent({ key: "Control" }));
    expect(config.setStepsVisible).not.toHaveBeenCalled();
  });

  it("toggles play and prevents default on Space over the timeline", () => {
    const config = makeConfig();

    mount(config);
    const event = keyEvent({ code: "Space" });

    windowBus.dispatch("keydown", event);
    expect(config.togglePlay).toHaveBeenCalledOnce();
    expect(event.preventDefault).toHaveBeenCalledOnce();
  });

  it("does nothing for keys other than Space or a modifier", () => {
    const config = makeConfig();

    mount(config);
    windowBus.dispatch("keydown", keyEvent({ code: "KeyA" }));
    expect(config.togglePlay).not.toHaveBeenCalled();
    expect(config.setStepsVisible).not.toHaveBeenCalled();
  });

  it("ignores auto-repeated Space so holding it does not rapid-toggle", () => {
    const config = makeConfig();

    mount(config);
    windowBus.dispatch("keydown", keyEvent({ code: "Space", repeat: true }));
    expect(config.togglePlay).not.toHaveBeenCalled();
  });

  it("ignores Space while a modal is open", () => {
    const config = makeConfig({ anyModalOpen: vi.fn(() => true) });

    mount(config);
    windowBus.dispatch("keydown", keyEvent({ code: "Space" }));
    expect(config.togglePlay).not.toHaveBeenCalled();
  });

  it("ignores Space typed into an editable field", () => {
    const config = makeConfig();

    mount(config);
    windowBus.dispatch("keydown", keyEvent({ code: "Space", target: new FakeElement("INPUT") }));
    expect(config.togglePlay).not.toHaveBeenCalled();
  });

  it("ignores Space inside a contentEditable element", () => {
    const config = makeConfig();

    mount(config);
    const target = new FakeElement("DIV", true);

    windowBus.dispatch("keydown", keyEvent({ code: "Space", target }));
    expect(config.togglePlay).not.toHaveBeenCalled();
  });
});

describe("createGlobalKeys other listeners", () => {
  it("hides steps on modifier keyup", () => {
    const config = makeConfig();

    mount(config);
    windowBus.dispatch("keyup", keyEvent({ key: "Meta" }));
    expect(config.setStepsVisible).toHaveBeenCalledWith(false);
  });

  it("hides steps on window blur", () => {
    const config = makeConfig();

    mount(config);
    windowBus.dispatch("blur");
    expect(config.setStepsVisible).toHaveBeenCalledWith(false);
  });

  it("persists when the document becomes hidden", () => {
    const config = makeConfig();

    mount(config);
    documentBus.hidden = true;
    documentBus.dispatch("visibilitychange");
    expect(config.persistNow).toHaveBeenCalledOnce();
  });

  it("does not persist while the document stays visible", () => {
    const config = makeConfig();

    mount(config);
    documentBus.dispatch("visibilitychange");
    expect(config.persistNow).not.toHaveBeenCalled();
  });

  it("persists on pagehide", () => {
    const config = makeConfig();

    mount(config);
    windowBus.dispatch("pagehide");
    expect(config.persistNow).toHaveBeenCalledOnce();
  });
});

describe("createGlobalKeys cleanup", () => {
  it("removes every listener on dispose", () => {
    const config = makeConfig();
    const dispose = mount(config);

    dispose();
    windowBus.dispatch("keydown", keyEvent({ code: "Space" }));
    expect(config.togglePlay).not.toHaveBeenCalled();
    expect(windowBus.listenerCount("keydown")).toBe(0);
    expect(documentBus.listenerCount("visibilitychange")).toBe(0);
  });
});
