import { describe, it, expect } from "vitest";
import { createDialogStore } from "./dialogStore";

describe("createDialogStore", () => {
  it("starts with no dialog open", () => {
    const dialog = createDialogStore();

    expect(dialog.active()).toBeNull();
  });

  it("setActive opens a dialog by kind", () => {
    const dialog = createDialogStore();

    dialog.setActive("worlds");
    expect(dialog.active()).toBe("worlds");

    dialog.setActive("settings");
    expect(dialog.active()).toBe("settings");
  });

  it("clear closes the active dialog", () => {
    const dialog = createDialogStore();

    dialog.setActive("event");
    dialog.clear();

    expect(dialog.active()).toBeNull();
  });
});
