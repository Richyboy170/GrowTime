import { parseISO, format, subDays, isAfter, getHours } from 'date-fns';
import type { GrowthRecord } from '../types';

/**
 * Calculates the current and longest streaks from growth records.
 *
 * Current streak: consecutive days ending today (or yesterday if nothing logged today yet)
 * that have at least one growth record.
 *
 * Longest streak: the longest consecutive run of logged days ever.
 *
 * @param records - All growth records (need not be sorted)
 * @param today - Today's date as YYYY-MM-DD
 */
export function calculateStreak(
  records: GrowthRecord[],
  today: string,
): { currentStreak: number; longestStreak: number } {
  if (records.length === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Collect unique dates that have records
  const loggedDates = new Set<string>();
  for (const record of records) {
    loggedDates.add(record.date);
  }

  if (loggedDates.size === 0) {
    return { currentStreak: 0, longestStreak: 0 };
  }

  // Sort unique dates chronologically
  const sortedDates = Array.from(loggedDates).sort();

  // Calculate longest streak across all dates
  let longestStreak = 1;
  let runLength = 1;

  for (let i = 1; i < sortedDates.length; i++) {
    const prev = parseISO(sortedDates[i - 1]);
    const curr = parseISO(sortedDates[i]);
    const diffMs = curr.getTime() - prev.getTime();
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      runLength++;
      longestStreak = Math.max(longestStreak, runLength);
    } else {
      runLength = 1;
    }
  }

  // Calculate current streak: walk backwards from today
  let currentStreak = 0;
  const todayDate = parseISO(today);
  let checkDate = todayDate;

  // If today has a log, include it; otherwise start from yesterday
  if (loggedDates.has(today)) {
    currentStreak = 1;
    checkDate = subDays(todayDate, 1);
  } else {
    const yesterday = format(subDays(todayDate, 1), 'yyyy-MM-dd');
    if (!loggedDates.has(yesterday)) {
      return { currentStreak: 0, longestStreak };
    }
    currentStreak = 1;
    checkDate = subDays(todayDate, 2);
  }

  // Walk backwards counting consecutive logged days
  while (true) {
    const dateStr = format(checkDate, 'yyyy-MM-dd');
    if (loggedDates.has(dateStr)) {
      currentStreak++;
      checkDate = subDays(checkDate, 1);
    } else {
      break;
    }
  }

  longestStreak = Math.max(longestStreak, currentStreak);

  return { currentStreak, longestStreak };
}

/**
 * Returns true if the user hasn't logged today and it's past 8 PM,
 * signaling their streak is at risk.
 *
 * @param lastLogDate - The most recent log date as YYYY-MM-DD
 * @param now - Current Date object
 */
export function isStreakAtRisk(lastLogDate: string, now: Date): boolean {
  const todayStr = format(now, 'yyyy-MM-dd');
  const hour = getHours(now);

  // If the user already logged today, streak is safe
  if (lastLogDate === todayStr) {
    return false;
  }

  // Past 8 PM with no log today → streak at risk
  return hour >= 20;
}
