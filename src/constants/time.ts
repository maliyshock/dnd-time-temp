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
