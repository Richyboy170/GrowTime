import { useEffect, useRef, useCallback, useState } from 'react';
import { formatTime } from '../utils/dateUtils';

interface UseTimerOptions {
  /** Target duration in minutes for progress calculation (default: 30) */
  targetMinutes?: number;
}

interface UseTimerReturn {
  /** Elapsed seconds since timer started */
  elapsedSeconds: number;
  /** Formatted elapsed time as "MM:SS" */
  elapsedFormatted: string;
  /** Progress toward target (0-1) */
  progressPercent: number;
  /** Whether the timer is currently running */
  isRunning: boolean;
  /** Start the timer */
  startTimer: () => void;
  /** Pause the timer */
  pauseTimer: () => void;
  /** Resume the timer after pausing */
  resumeTimer: () => void;
  /** Stop and reset the timer, returns total elapsed seconds */
  stopTimer: () => number;
}

/**
 * Local timer hook that manages a countdown/up timer with interval ticking.
 * Wraps setInterval internally and cleans up on unmount.
 *
 * This is a UI-level timer. For persisted timer sessions, use the timerStore
 * which writes to the database.
 */
export function useTimer(options: UseTimerOptions = {}): UseTimerReturn {
  const { targetMinutes = 30 } = options;
  const targetSeconds = targetMinutes * 60;

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTickInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startTicking = useCallback(() => {
    clearTickInterval();
    intervalRef.current = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
  }, [clearTickInterval]);

  const startTimer = useCallback(() => {
    setElapsedSeconds(0);
    setIsRunning(true);
    startTicking();
  }, [startTicking]);

  const pauseTimer = useCallback(() => {
    setIsRunning(false);
    clearTickInterval();
  }, [clearTickInterval]);

  const resumeTimer = useCallback(() => {
    setIsRunning(true);
    startTicking();
  }, [startTicking]);

  const stopTimer = useCallback((): number => {
    setIsRunning(false);
    clearTickInterval();
    const total = elapsedSeconds;
    setElapsedSeconds(0);
    return total;
  }, [clearTickInterval, elapsedSeconds]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      clearTickInterval();
    };
  }, [clearTickInterval]);

  const elapsedFormatted = formatTime(elapsedSeconds);
  const progressPercent = targetSeconds > 0
    ? Math.min(elapsedSeconds / targetSeconds, 1)
    : 0;

  return {
    elapsedSeconds,
    elapsedFormatted,
    progressPercent,
    isRunning,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
  };
}
