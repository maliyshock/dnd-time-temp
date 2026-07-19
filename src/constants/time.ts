const SECOND = 1;

export const MS_PER_SEC = 1000;

export const MINUTE = SECOND * 60;
export const HOUR = MINUTE * 60;
const DAY_HOURS = 24;

export const DAY = DAY_HOURS * HOUR;
export const DAYS_IN_MONTH = 30;

export const MONTH = DAYS_IN_MONTH * DAY;

export const MONTHS_NAMES: string[] = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTHS_IN_YEAR = MONTHS_NAMES.length;

export const YEAR = MONTH * MONTHS_IN_YEAR;

export type Segment = "hours" | "minutes" | "seconds";

export type StepConfig = {
  unit: number;
  steps: number[];
};

// TODO: remove 1 from the config
export const STEP_CONFIG: Record<Segment, StepConfig> = {
  hours: { unit: HOUR, steps: [1, 4, 8, 12] },
  minutes: { unit: MINUTE, steps: [1, 5, 15, 30] },
  seconds: { unit: 1, steps: [1, 6, 30] },
};
