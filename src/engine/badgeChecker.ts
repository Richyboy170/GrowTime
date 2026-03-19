import { format } from 'date-fns';
import type { Badge, BadgeType, TreeStage } from '../types';

/** All badge definitions with display metadata. */
export const BADGE_DEFINITIONS: Record<BadgeType, { title: string; description: string; emoji: string }> = {
  first_tree: {
    title: 'First Seed',
    description: 'Plant your first tree by adding an app to track.',
    emoji: '🌱',
  },
  five_trees: {
    title: 'Growing Garden',
    description: 'Reach 5 trees in your forest.',
    emoji: '🌿',
  },
  ten_trees: {
    title: 'Forest Keeper',
    description: 'Grow your forest to 10 trees.',
    emoji: '🌲',
  },
  streak_7: {
    title: 'Week Warrior',
    description: 'Log your usage 7 days in a row.',
    emoji: '🔥',
  },
  streak_30: {
    title: 'Monthly Master',
    description: 'Maintain a 30-day logging streak.',
    emoji: '⚡',
  },
  streak_100: {
    title: 'Century Club',
    description: 'An incredible 100-day streak!',
    emoji: '💎',
  },
  grand_tree: {
    title: 'Grand Arborist',
    description: 'Grow any tree to the Grand Tree stage.',
    emoji: '🏆',
  },
  early_bird: {
    title: 'Early Bird',
    description: 'Log usage before 8 AM.',
    emoji: '🐦',
  },
  night_owl: {
    title: 'Night Owl',
    description: 'Log usage after 10 PM.',
    emoji: '🦉',
  },
  balanced: {
    title: 'Balanced Forest',
    description: 'Keep all active trees within 1 growth stage of each other.',
    emoji: '⚖️',
  },
};

/** Context required to evaluate badge eligibility. */
export interface BadgeContext {
  totalTrees: number;
  treesAtStage: Map<TreeStage, number>;
  currentStreak: number;
  longestStreak: number;
  totalRecords: number;
  existingBadges: Badge[];
  /** Hour (0–23) of the current or most recent log, used for early_bird / night_owl */
  logHour?: number;
  /** All active tree stages for the balanced badge check */
  activeTreeStages?: TreeStage[];
}

/** Generates a unique ID for a new badge. */
function generateBadgeId(): string {
  return Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}

/** Creates a Badge object for a given type. */
function makeBadge(type: BadgeType): Badge {
  const def = BADGE_DEFINITIONS[type];
  return {
    id: generateBadgeId(),
    type,
    dateEarned: format(new Date(), 'yyyy-MM-dd'),
    title: def.title,
    description: def.description,
  };
}

/**
 * Checks all badge rules and returns an array of newly earned badges
 * (ones not already present in existingBadges).
 */
export function checkForNewBadges(context: BadgeContext): Badge[] {
  const earned = new Set(context.existingBadges.map(b => b.type));
  const newBadges: Badge[] = [];

  function award(type: BadgeType): void {
    if (!earned.has(type)) {
      newBadges.push(makeBadge(type));
      earned.add(type); // prevent double-awarding within same check
    }
  }

  // Tree count badges
  if (context.totalTrees >= 1) award('first_tree');
  if (context.totalTrees >= 5) award('five_trees');
  if (context.totalTrees >= 10) award('ten_trees');

  // Streak badges
  if (context.currentStreak >= 7) award('streak_7');
  if (context.currentStreak >= 30) award('streak_30');
  if (context.currentStreak >= 100) award('streak_100');

  // Grand tree: any tree at stage 5
  const grandCount = context.treesAtStage.get(5 as TreeStage) ?? 0;
  if (grandCount > 0) award('grand_tree');

  // Time-of-day badges
  if (context.logHour !== undefined) {
    if (context.logHour < 8) award('early_bird');
    if (context.logHour >= 22) award('night_owl');
  }

  // Balanced: all active trees within 1 stage of each other
  if (context.activeTreeStages && context.activeTreeStages.length >= 2) {
    const stages = context.activeTreeStages;
    const minStage = Math.min(...stages);
    const maxStage = Math.max(...stages);
    if (maxStage - minStage <= 1) {
      award('balanced');
    }
  }

  return newBadges;
}
