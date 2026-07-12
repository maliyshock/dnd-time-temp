import { MINUTE } from "../../../constants/time";

export const snapMin = (sec: number): number => Math.round(sec / MINUTE) * MINUTE;
