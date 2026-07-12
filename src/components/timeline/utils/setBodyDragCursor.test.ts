import { describe, it, expect, beforeEach, vi } from "vitest";
import { setBodyDragCursor } from "./setBodyDragCursor";

const createFakeBody = () => {
  const classes: string[] = [];

  return {
    classes,
    classList: {
      add: (name: string) => {
        if (!classes.includes(name)) classes.push(name);
      },
      remove: (...names: string[]) => {
        for (const name of names) {
          const index = classes.indexOf(name);

          if (index !== -1) classes.splice(index, 1);
        }
      },
    },
  };
};

describe("setBodyDragCursor", () => {
  let body: ReturnType<typeof createFakeBody>;

  beforeEach(() => {
    body = createFakeBody();
    vi.stubGlobal("document", { body });
  });

  it("adds the move class for a move drag", () => {
    setBodyDragCursor("move");

    expect(body.classes).toEqual(["drag-cursor-move"]);
  });

  it("adds the resize class for either resize direction", () => {
    setBodyDragCursor("resize-l");
    expect(body.classes).toEqual(["drag-cursor-resize"]);

    setBodyDragCursor("resize-r");
    expect(body.classes).toEqual(["drag-cursor-resize"]);
  });

  it("replaces the previous mode class when the mode changes", () => {
    setBodyDragCursor("move");
    setBodyDragCursor("resize-l");

    expect(body.classes).toEqual(["drag-cursor-resize"]);
  });

  it("removes every drag class when the mode is null", () => {
    setBodyDragCursor("move");
    setBodyDragCursor(null);

    expect(body.classes).toEqual([]);
  });
});
