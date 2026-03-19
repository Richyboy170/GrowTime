export {
  calculateGrowthPoints,
  getStageForPoints,
  getProgressToNextStage,
  getTreeHealth,
  getDailyGrowthSummary,
  type StageProgress,
  type TreeHealth,
  type DailyGrowthSummary,
} from './growthCalculator';

export {
  calculateStreak,
  isStreakAtRisk,
} from './streakCalculator';

export {
  checkForNewBadges,
  BADGE_DEFINITIONS,
  type BadgeContext,
} from './badgeChecker';
