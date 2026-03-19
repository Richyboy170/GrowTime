import {
  format,
  parseISO,
  isToday as fnsIsToday,
  isYesterday as fnsIsYesterday,
  subDays,
  eachDayOfInterval,
} from 'date-fns';

/** Returns today's date as YYYY-MM-DD */
export function getToday(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

/** Returns yesterday's date as YYYY-MM-DD */
export function getYesterday(): string {
  return format(subDays(new Date(), 1), 'yyyy-MM-dd');
}

/** Formats an ISO date string to "Mon, Mar 16" */
export function formatDate(isoString: string): string {
  return format(parseISO(isoString), 'EEE, MMM d');
}

/** Formats seconds into "MM:SS" display string */
export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/** Formats minutes into human-readable string like "1h 30m" or "45m" */
export function formatMinutes(minutes: number): string {
  if (minutes < 1) return '0m';
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/** Returns true if the given YYYY-MM-DD date string is today */
export function isToday(dateString: string): boolean {
  return fnsIsToday(parseISO(dateString));
}

/** Returns true if the given YYYY-MM-DD date string is yesterday */
export function isYesterday(dateString: string): boolean {
  return fnsIsYesterday(parseISO(dateString));
}

/** Returns an array of YYYY-MM-DD strings for every day in the range (inclusive) */
export function getDaysInRange(start: string, end: string): string[] {
  const startDate = parseISO(start);
  const endDate = parseISO(end);
  if (startDate > endDate) return [];
  return eachDayOfInterval({ start: startDate, end: endDate }).map((d) =>
    format(d, 'yyyy-MM-dd')
  );
}

/** Returns the last 7 days as YYYY-MM-DD strings (most recent last) */
export function getWeekDates(): string[] {
  const today = new Date();
  return eachDayOfInterval({
    start: subDays(today, 6),
    end: today,
  }).map((d) => format(d, 'yyyy-MM-dd'));
}

/** Returns the last 30 days as YYYY-MM-DD strings (most recent last) */
export function getMonthDates(): string[] {
  const today = new Date();
  return eachDayOfInterval({
    start: subDays(today, 29),
    end: today,
  }).map((d) => format(d, 'yyyy-MM-dd'));
}
