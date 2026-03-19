import {
  type GrowthRecord,
  type TreeStage,
  GROWTH_STAGES,
} from '../types';

/**
 * Growth point tiers with diminishing returns.
 * Encourages moderate usage over binge sessions.
 */
const POINT_TIERS = [
  { upTo: 30, rate: 1.0 },
  { upTo: 60, rate: 0.5 },
  { upTo: 90, rate: 0.25 },
  { upTo: Infinity, rate: 0.1 },
] as const;

/**
 * Converts daily minutes of app usage into growth points.
 * Uses diminishing returns so moderate usage is most rewarding.
 *
 * @example
 * calculateGrowthPoints(45) // 30×1.0 + 15×0.5 = 37.5
 */
export function calculateGrowthPoints(minutesUsed: number): number {
  if (minutesUsed <= 0) return 0;

  let points = 0;
  let remaining = minutesUsed;
  let prevBoundary = 0;

  for (const tier of POINT_TIERS) {
    const tierMinutes = tier.upTo - prevBoundary;
    const used = Math.min(remaining, tierMinutes);
    points += used * tier.rate;
    remaining -= used;
    prevBoundary = tier.upTo;
    if (remaining <= 0) break;
  }

  return Math.round(points * 100) / 100;
}

/**
 * Returns the current growth stage (0–5) based on total accumulated points.
 * Walks the GROWTH_STAGES thresholds in reverse to find the highest unlocked stage.
 */
export function getStageForPoints(totalPoints: number): TreeStage {
  for (let i = GROWTH_STAGES.length - 1; i >= 0; i--) {
    if (totalPoints >= GROWTH_STAGES[i].pointsRequired) {
      return GROWTH_STAGES[i].stage;
    }
  }
  return 0;
}

export interface StageProgress {
  current: TreeStage;
  next: TreeStage | null;
  /** 0–1 progress toward the next stage */
  progress: number;
  /** Total points still needed to reach the next stage */
  pointsNeeded: number;
  /** Points earned within the current stage bracket */
  pointsIntoStage: number;
}

/**
 * Returns detailed progress information toward the next growth stage.
 * If already at Grand Tree (stage 5), next is null and progress is 1.
 */
export function getProgressToNextStage(totalPoints: number): StageProgress {
  const current = getStageForPoints(totalPoints);

  if (current === 5) {
    return {
      current: 5,
      next: null,
      progress: 1,
      pointsNeeded: 0,
      pointsIntoStage: totalPoints - GROWTH_STAGES[5].pointsRequired,
    };
  }

  const currentConfig = GROWTH_STAGES[current];
  const nextConfig = GROWTH_STAGES[current + 1];

  const pointsIntoStage = totalPoints - currentConfig.pointsRequired;
  const stageSpan = nextConfig.pointsRequired - currentConfig.pointsRequired;
  const progress = stageSpan > 0 ? pointsIntoStage / stageSpan : 0;
  const pointsNeeded = nextConfig.pointsRequired - totalPoints;

  return {
    current,
    next: nextConfig.stage,
    progress: Math.min(Math.max(progress, 0), 1),
    pointsNeeded: Math.max(pointsNeeded, 0),
    pointsIntoStage,
  };
}

export type TreeHealth = 'thriving' | 'healthy' | 'okay' | 'stressed' | 'wilting';

/**
 * Determines tree health based on today's usage minutes.
 * Moderate usage (15–45 min) is "thriving"; overuse (90+) causes stress.
 */
export function getTreeHealth(todayMinutes: number): TreeHealth {
  if (todayMinutes <= 0) return 'wilting';
  if (todayMinutes <= 15) return 'okay';
  if (todayMinutes <= 45) return 'thriving';
  if (todayMinutes <= 90) return 'healthy';
  return 'stressed';
}

export interface DailyGrowthSummary {
  totalMinutes: number;
  totalPoints: number;
  topApp: string | null;
  treesThatGrew: string[];
}

/**
 * Summarizes a day's growth across all apps.
 * Identifies the top-contributing app and lists apps whose trees accumulated points.
 */
export function getDailyGrowthSummary(records: GrowthRecord[]): DailyGrowthSummary {
  if (records.length === 0) {
    return { totalMinutes: 0, totalPoints: 0, topApp: null, treesThatGrew: [] };
  }

  let totalMinutes = 0;
  let totalPoints = 0;
  const appMinutes = new Map<string, number>();

  for (const record of records) {
    totalMinutes += record.minutesUsed;
    totalPoints += record.pointsEarned;
    appMinutes.set(
      record.trackedAppId,
      (appMinutes.get(record.trackedAppId) ?? 0) + record.minutesUsed,
    );
  }

  // Find app with highest usage
  let topApp: string | null = null;
  let topMinutes = 0;
  appMinutes.forEach((minutes, appId) => {
    if (minutes > topMinutes) {
      topMinutes = minutes;
      topApp = appId;
    }
  });

  // All apps that earned points
  const grewSet = new Set(records.filter(r => r.pointsEarned > 0).map(r => r.trackedAppId));
  const treesThatGrew = Array.from(grewSet);

  return {
    totalMinutes: Math.round(totalMinutes * 100) / 100,
    totalPoints: Math.round(totalPoints * 100) / 100,
    topApp,
    treesThatGrew,
  };
}
