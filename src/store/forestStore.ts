import { create } from 'zustand';
import type { TreeState, TrackedApp, TreeSpecies } from '../types';
import { GROWTH_STAGES } from '../types';
import * as db from '../db';

interface ForestState {
  trees: TreeState[];
  trackedApps: TrackedApp[];
  isLoading: boolean;

  loadForest: () => Promise<void>;
  addTrackedApp: (app: {
    name: string;
    iconEmoji: string;
    iconColor: string;
    treeSpecies: TreeSpecies;
  }) => Promise<TrackedApp>;
  removeTrackedApp: (id: string) => Promise<void>;
  updateTreeGrowth: (appId: string, points: number) => Promise<TreeState | null>;
  refreshTodayPoints: () => Promise<void>;
}

export const useForestStore = create<ForestState>((set, get) => ({
  trees: [],
  trackedApps: [],
  isLoading: false,

  loadForest: async () => {
    set({ isLoading: true });
    try {
      const [apps, trees] = await Promise.all([
        db.getActiveApps(),
        db.getAllTreeStates(),
      ]);
      set({ trackedApps: apps, trees, isLoading: false });
    } catch (error) {
      console.error('Failed to load forest:', error);
      set({ isLoading: false });
    }
  },

  addTrackedApp: async (appData) => {
    try {
      const now = new Date().toISOString();
      const app = await db.addApp({
        name: appData.name,
        iconEmoji: appData.iconEmoji,
        iconColor: appData.iconColor,
        treeSpecies: appData.treeSpecies,
        dateAdded: now,
        isActive: true,
      });
      const treeState = await db.createTreeState(app.id);

      // Update the profile tree count
      const profile = await db.getProfile();
      if (profile) {
        await db.updateProfile({ totalTrees: profile.totalTrees + 1 });
      }

      set((state) => ({
        trackedApps: [...state.trackedApps, app],
        trees: [...state.trees, treeState],
      }));
      return app;
    } catch (error) {
      console.error('Failed to add tracked app:', error);
      throw error;
    }
  },

  removeTrackedApp: async (id: string) => {
    try {
      await db.removeApp(id);

      const profile = await db.getProfile();
      if (profile && profile.totalTrees > 0) {
        await db.updateProfile({ totalTrees: profile.totalTrees - 1 });
      }

      set((state) => ({
        trackedApps: state.trackedApps.filter((a) => a.id !== id),
        trees: state.trees.filter((t) => t.trackedAppId !== id),
      }));
    } catch (error) {
      console.error('Failed to remove tracked app:', error);
      throw error;
    }
  },

  updateTreeGrowth: async (appId: string, points: number) => {
    try {
      const tree = get().trees.find((t) => t.trackedAppId === appId);
      if (!tree) return null;

      const newTotalPoints = tree.totalGrowthPoints + points;
      const newTodayPoints = tree.todayPoints + points;

      // Calculate new stage
      let newStage = tree.currentStage;
      for (let i = GROWTH_STAGES.length - 1; i >= 0; i--) {
        if (newTotalPoints >= GROWTH_STAGES[i].pointsRequired) {
          newStage = GROWTH_STAGES[i].stage;
          break;
        }
      }

      const now = new Date().toISOString();
      await db.updateTreeState(appId, {
        totalGrowthPoints: newTotalPoints,
        todayPoints: newTodayPoints,
        currentStage: newStage,
        lastWatered: now,
      });

      const updatedTree: TreeState = {
        ...tree,
        totalGrowthPoints: newTotalPoints,
        todayPoints: newTodayPoints,
        currentStage: newStage,
        lastWatered: now,
      };

      set((state) => ({
        trees: state.trees.map((t) =>
          t.trackedAppId === appId ? updatedTree : t
        ),
      }));

      return updatedTree;
    } catch (error) {
      console.error('Failed to update tree growth:', error);
      throw error;
    }
  },

  refreshTodayPoints: async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const todayRecords = await db.getRecordsByDate(today);
      const { trees } = get();

      const pointsByApp = new Map<string, number>();
      for (const record of todayRecords) {
        const current = pointsByApp.get(record.trackedAppId) ?? 0;
        pointsByApp.set(record.trackedAppId, current + record.pointsEarned);
      }

      const updatedTrees = trees.map((tree) => ({
        ...tree,
        todayPoints: pointsByApp.get(tree.trackedAppId) ?? 0,
      }));

      // Write through to DB
      for (const tree of updatedTrees) {
        await db.updateTreeState(tree.trackedAppId, {
          todayPoints: tree.todayPoints,
        });
      }

      set({ trees: updatedTrees });
    } catch (error) {
      console.error('Failed to refresh today points:', error);
    }
  },
}));
