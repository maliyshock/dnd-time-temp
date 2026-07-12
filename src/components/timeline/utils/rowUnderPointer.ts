import { ROW_H } from "../geometry";

export const rowUnderPointer = (clientY: number, chartTopClient: number, trackCount: number): number => {
  const row = Math.floor((clientY - chartTopClient) / ROW_H);

  return Math.max(0, Math.min(trackCount - 1, row));
};
