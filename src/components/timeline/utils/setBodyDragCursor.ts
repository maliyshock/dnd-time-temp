export type DragMode = "move" | "resize-l" | "resize-r";

const MOVE_CLASS = "drag-cursor-move";
const RESIZE_CLASS = "drag-cursor-resize";

const CLASS_BY_MODE: Record<DragMode, string> = {
  "move": MOVE_CLASS,
  "resize-l": RESIZE_CLASS,
  "resize-r": RESIZE_CLASS,
};

export const setBodyDragCursor = (mode: DragMode | null): void => {
  document.body.classList.remove(MOVE_CLASS, RESIZE_CLASS);
  if (mode !== null) document.body.classList.add(CLASS_BY_MODE[mode]);
};
