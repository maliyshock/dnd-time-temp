import { ROW_H } from "../geometry";

type RowUnderPointerArgs = { clientY: number; chartTopClient: number; trackCount: number };

export const rowUnderPointer = ({ clientY, chartTopClient, trackCount }: RowUnderPointerArgs): number => {
  const row = Math.floor((clientY - chartTopClient) / ROW_H);

  return Math.max(0, Math.min(trackCount - 1, row));
};
