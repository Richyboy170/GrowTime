import { create } from 'zustand';
import type { TimerSession } from '../types';
import * as db from '../db';

interface TimerState {
  activeSession: TimerSession | null;
  elapsedSeconds: number;
  isRunning: boolean;

  startTimer: (appId: string) => Promise<void>;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => Promise<{ minutes: number; session: TimerSession } | null>;
  tick: () => void;
  restoreSession: () => Promise<void>;
}

export const useTimerStore = create<TimerState>((set, get) => ({
  activeSession: null,
  elapsedSeconds: 0,
  isRunning: false,

  startTimer: async (appId: string) => {
    try {
      // End any existing active session first
      const existing = await db.getActiveSession();
      if (existing) {
        const elapsed = Math.floor(
          (Date.now() - new Date(existing.startTime).getTime()) / 1000
        );
        await db.endSession(existing.id, Math.floor(elapsed / 60));
      }

      const session = await db.startSession(appId);
      set({
        activeSession: session,
        elapsedSeconds: 0,
        isRunning: true,
      });
    } catch (error) {
      console.error('Failed to start timer:', error);
      throw error;
    }
  },

  pauseTimer: () => {
    set({ isRunning: false });
  },

  resumeTimer: () => {
    const { activeSession } = get();
    if (activeSession) {
      set({ isRunning: true });
    }
  },

  stopTimer: async () => {
    const { activeSession, elapsedSeconds } = get();
    if (!activeSession) return null;

    try {
      const minutes = Math.round(elapsedSeconds / 60);
      await db.endSession(activeSession.id, minutes);

      const finishedSession: TimerSession = {
        ...activeSession,
        endTime: new Date().toISOString(),
        minutes,
        isActive: false,
      };

      set({
        activeSession: null,
        elapsedSeconds: 0,
        isRunning: false,
      });

      return { minutes, session: finishedSession };
    } catch (error) {
      console.error('Failed to stop timer:', error);
      throw error;
    }
  },

  tick: () => {
    const { isRunning } = get();
    if (isRunning) {
      set((state) => ({ elapsedSeconds: state.elapsedSeconds + 1 }));
    }
  },

  restoreSession: async () => {
    try {
      const session = await db.getActiveSession();
      if (session) {
        const elapsed = Math.floor(
          (Date.now() - new Date(session.startTime).getTime()) / 1000
        );
        set({
          activeSession: session,
          elapsedSeconds: elapsed,
          isRunning: true,
        });
      }
    } catch (error) {
      console.error('Failed to restore session:', error);
    }
  },
}));
