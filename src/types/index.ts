export type TreeStage = 0 | 1 | 2 | 3 | 4 | 5;
export type InputSource = 'manual' | 'timer' | 'auto';

export interface TrackedApp {
  id: string;
  name: string;
  iconEmoji: string;
  iconColor: string;
  treeSpecies: TreeSpecies;
  dateAdded: string; // ISO date
  isActive: boolean;
}

export interface TreeState {
  id: string;
  trackedAppId: string;
  currentStage: TreeStage;
  totalGrowthPoints: number;
  todayPoints: number;
  lastWatered: string; // ISO date
}

export interface GrowthRecord {
  id: string;
  trackedAppId: string;
  date: string; // ISO date YYYY-MM-DD
  minutesUsed: number;
  pointsEarned: number;
  source: InputSource;
}

export interface UserProfile {
  id: string;
  forestName: string;
  createdAt: string;
  streakCount: number;
  longestStreak: number;
  totalTrees: number;
}

export interface Badge {
  id: string;
  type: BadgeType;
  dateEarned: string;
  title: string;
  description: string;
}

export interface TimerSession {
  id: string;
  trackedAppId: string;
  startTime: string;
  endTime: string | null;
  minutes: number;
  isActive: boolean;
}

export type TreeSpecies = 'oak' | 'cherry' | 'pine' | 'maple' | 'willow' | 'bamboo' | 'palm' | 'birch';

export type BadgeType =
  | 'first_tree'
  | 'streak_7'
  | 'streak_30'
  | 'streak_100'
  | 'grand_tree'
  | 'five_trees'
  | 'ten_trees'
  | 'early_bird'
  | 'night_owl'
  | 'balanced';

export interface GrowthStageConfig {
  stage: TreeStage;
  name: string;
  pointsRequired: number;
  description: string;
}

export const GROWTH_STAGES: GrowthStageConfig[] = [
  { stage: 0, name: 'Seed', pointsRequired: 0, description: 'A small seed in soil' },
  { stage: 1, name: 'Sprout', pointsRequired: 50, description: 'Green shoot breaking through' },
  { stage: 2, name: 'Sapling', pointsRequired: 200, description: 'Small trunk with leaves' },
  { stage: 3, name: 'Young Tree', pointsRequired: 600, description: 'Medium tree with branches' },
  { stage: 4, name: 'Mature Tree', pointsRequired: 1500, description: 'Full canopy, thick trunk' },
  { stage: 5, name: 'Grand Tree', pointsRequired: 4000, description: 'Majestic, rich foliage' },
];
