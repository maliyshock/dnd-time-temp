import { describe, it, expect } from "vitest";
import { createUiStore } from "./uiStore";

describe("createUiStore", () => {
  it("starts with steps hidden", () => {
    const ui = createUiStore();

    expect(ui.stepsVisible()).toBe(false);
  });

  it("publishes steps visibility changes", () => {
    const ui = createUiStore();

    ui.setStepsVisible(true);
    expect(ui.stepsVisible()).toBe(true);

    ui.setStepsVisible(false);
    expect(ui.stepsVisible()).toBe(false);
  });

  it("hides the cookie banner by default", () => {
    const ui = createUiStore();

    expect(ui.cookieVisible()).toBe(false);
  });

  it("shows the cookie banner when asked to start visible", () => {
    const ui = createUiStore({ cookieVisibleInitially: true });

    expect(ui.cookieVisible()).toBe(true);
  });

  it("publishes cookie banner visibility changes", () => {
    const ui = createUiStore();

    ui.setCookieVisible(true);
    expect(ui.cookieVisible()).toBe(true);

    ui.setCookieVisible(false);
    expect(ui.cookieVisible()).toBe(false);
  });
});
