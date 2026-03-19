import { create } from 'zustand';
import type { UserProfile, Badge, BadgeType, TreeStage } from '../types';
import * as db from '../db';

interface TodaySummary {
  totalMinutes: number;
  totalPoints: number;
  appsLogged: number;
}

interface UserState {
  profile: UserProfile | null;
  badges: Badge[];
  todaySummary: TodaySummary;

  loadProfile: () => Promise<void>;
  createNewProfile: (forestName: string) => Promise<void>;
  updateStreak: () => Promise<void>;
  checkAndAwardBadges: (context: {
    totalTrees: number;
    treesAtStage: Map<TreeStage, number>;
    currentStreak: number;
    longestStreak: number;
    totalRecords: number;
    allStages: TreeStage[];
  }) => Promise<Badge[]>;
  getTodaySummary: () => Promise<TodaySummary>;
  updateForestName: (name: string) => Promise<void>;
}

const BADGE_DEFINITIONS: Record<BadgeType, { title: string; description: string }> = {
  first_tree: { title: 'First Seed', description: 'Planted your first tree!' },
  five_trees: { title: 'Growing Garden', description: 'You have 5 trees in your forest!' },
  ten_trees: { title: 'Forest Keeper', description: '10 trees! Your forest is flourishing!' },
  streak_7: { title: 'Week Warrior', description: '7-day logging streak!' },
  streak_30: { title: 'Monthly Master', description: '30-day logging streak!' },
  streak_100: { title: 'Century Club', description: '100-day logging streak!' },
  grand_tree: { title: 'Grand Guardian', description: 'A tree reached its Grand stage!' },
  early_bird: { title: 'Early Bird', description: 'Logged usage before 8 AM!' },
  night_owl: { title: 'Night Owl', description: 'Logged usage after 10 PM!' },
  balanced: { title: 'Balance Master', description: 'All trees within 1 stage of each other!' },
};

export const useUserStore = create<UserState>((set, get) => ({
  profile: null,
  badges: [],
  todaySummary: { totalMinutes: 0, totalPoints: 0, appsLogged: 0 },

  loadProfile: async () => {
    try {
      let profile = await db.getProfile();
      if (!profile) {
        profile = await db.createProfile('My Forest');
      }
      const badges = await db.getBadges();
      set({ profile, badges });
    } catch (error) {
      console.error('Failed to load profile:', error);
    }
  },

  createNewProfile: async (forestName: string) => {
    try {
      const profile = await db.createProfile(forestName);
      set({ profile });
    } catch (error) {
      console.error('Failed to create profile:', error);
      throw error;
    }
  },

  updateStreak: async () => {
    try {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];

      const yesterdayRecords = await db.getRecordsByDate(yesterdayStr);
      const { profile } = get();
      if (!profile) return;

      let newStreak: number;
      if (yesterdayRecords.length > 0) {
        newStreak = profile.streakCount + 1;
      } else {
        // Check if user already logged today — if so, keep streak at minimum 1
        const todayStr = new Date().toISOString().split('T')[0];
        const todayRecords = await db.getRecordsByDate(todayStr);
        newStreak = todayRecords.length > 0 ? 1 : 0;
      }

      const newLongest = Math.max(newStreak, profile.longestStreak);
      await db.updateProfile({
        streakCount: newStreak,
        longestStreak: newLongest,
      });

      set((state) => ({
        profile: state.profile
          ? { ...state.profile, streakCount: newStreak, longestStreak: newLongest }
          : null,
      }));
    } catch (error) {
      console.error('Failed to update streak:', error);
    }
  },

  checkAndAwardBadges: async (context) => {
    try {
      const { badges: existingBadges } = get();
      const existingTypes = new Set(existingBadges.map((b) => b.type));
      const newBadges: Badge[] = [];
      const now = new Date().toISOString();

      const checkAndAdd = async (type: BadgeType, condition: boolean) => {
        if (!existingTypes.has(type) && condition) {
          const def = BADGE_DEFINITIONS[type];
          const badge = await db.addBadge({
            type,
            dateEarned: now,
            title: def.title,
            description: def.description,
          });
          newBadges.push(badge);
        }
      };

      await checkAndAdd('first_tree', context.totalTrees >= 1);
      await checkAndAdd('five_trees', context.totalTrees >= 5);
      await checkAndAdd('ten_trees', context.totalTrees >= 10);
      await checkAndAdd('streak_7', context.currentStreak >= 7);
      await checkAndAdd('streak_30', context.currentStreak >= 30);
      await checkAndAdd('streak_100', context.currentStreak >= 100);
      await checkAndAdd('grand_tree', (context.treesAtStage.get(5) ?? 0) > 0);

      // Balanced: all active trees within 1 stage of each other
      if (context.allStages.length >= 2) {
        const minStage = Math.min(...context.allStages);
        const maxStage = Math.max(...context.allStages);
        await checkAndAdd('balanced', maxStage - minStage <= 1);
      }

      if (newBadges.length > 0) {
        set((state) => ({
          badges: [...state.badges, ...newBadges],
        }));
      }

      return newBadges;
    } catch (error) {
      console.error('Failed to check badges:', error);
      return [];
    }
  },

  getTodaySummary: async () => {
    try {
      const todayRecords = await db.getTodayRecords();
      const totalMinutes = todayRecords.reduce((sum, r) => sum + r.minutesUsed, 0);
      const totalPoints = todayRecords.reduce((sum, r) => sum + r.pointsEarned, 0);
      const appsLogged = new Set(todayRecords.map((r) => r.trackedAppId)).size;

      const summary: TodaySummary = { totalMinutes, totalPoints, appsLogged };
      set({ todaySummary: summary });
      return summary;
    } catch (error) {
      console.error('Failed to get today summary:', error);
      return { totalMinutes: 0, totalPoints: 0, appsLogged: 0 };
    }
  },

  updateForestName: async (name: string) => {
    try {
      await db.updateProfile({ forestName: name });
      set((state) => ({
        profile: state.profile ? { ...state.profile, forestName: name } : null,
      }));
    } catch (error) {
      console.error('Failed to update forest name:', error);
      throw error;
    }
  },
}));
