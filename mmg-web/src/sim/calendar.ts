export interface SimDate {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
}

export const START_DATE: SimDate = { year: 1990, month: 3, day: 11 };
export const CORE_ARC_END_DATE: SimDate = { year: 2005, month: 12, day: 31 };

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function addDays(date: SimDate, count = 1): SimDate {
  let { year, month, day } = date;
  let remaining = count;
  while (remaining > 0) {
    const dim = daysInMonth(year, month);
    if (day + remaining <= dim) {
      day += remaining;
      remaining = 0;
    } else {
      remaining -= dim - day + 1;
      day = 1;
      month += 1;
      if (month > 12) {
        month = 1;
        year += 1;
      }
    }
  }
  return { year, month, day };
}

export function compareDates(a: SimDate, b: SimDate): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month !== b.month) return a.month - b.month;
  return a.day - b.day;
}

export function formatSimDate(d: SimDate): string {
  const dayStr = String(d.day).padStart(2, '0');
  const monStr = MONTH_NAMES[d.month - 1] ?? 'Jan';
  return `${dayStr} ${monStr} ${d.year}`;
}

export function toIsoDate(d: SimDate): string {
  return `${d.year}-${String(d.month).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`;
}
