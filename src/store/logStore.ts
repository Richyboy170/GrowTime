import { create } from 'zustand';
import type { GrowthRecord } from '../types';
import * as db from '../db';

interface LogState {
  todayLogs: Map<string, number>; // appId -> minutes
  isSaving: boolean;

  setMinutes: (appId: string, minutes: number) => void;
  saveDayLog: (
    calculatePoints: (minutes: number) => number
  ) => Promise<GrowthRecord[]>;
  loadTodayLogs: () => Promise<void>;
  clearLogs: () => void;
}

export const useLogStore = create<LogState>((set, get) => ({
  todayLogs: new Map(),
  isSaving: false,

  setMinutes: (appId: string, minutes: number) => {
    set((state) => {
      const updated = new Map(state.todayLogs);
      if (minutes <= 0) {
        updated.delete(appId);
      } else {
        updated.set(appId, minutes);
      }
      return { todayLogs: updated };
    });
  },

  saveDayLog: async (calculatePoints) => {
    const { todayLogs } = get();
    if (todayLogs.size === 0) return [];

    set({ isSaving: true });
    try {
      const today = new Date().toISOString().split('T')[0];
      const records: GrowthRecord[] = [];

      for (const [appId, minutes] of todayLogs) {
        if (minutes <= 0) continue;

        const points = calculatePoints(minutes);
        const record = await db.addRecord({
          trackedAppId: appId,
          date: today,
          minutesUsed: minutes,
          pointsEarned: points,
          source: 'manual',
        });
        records.push(record);
      }

      // Clear the log form after saving
      set({ todayLogs: new Map(), isSaving: false });
      return records;
    } catch (error) {
      console.error('Failed to save day log:', error);
      set({ isSaving: false });
      throw error;
    }
  },

  loadTodayLogs: async () => {
    try {
      const todayRecords = await db.getTodayRecords();
      const logMap = new Map<string, number>();
      for (const record of todayRecords) {
        const existing = logMap.get(record.trackedAppId) ?? 0;
        logMap.set(record.trackedAppId, existing + record.minutesUsed);
      }
      set({ todayLogs: logMap });
    } catch (error) {
      console.error('Failed to load today logs:', error);
    }
  },

  clearLogs: () => {
    set({ todayLogs: new Map() });
  },
}));
