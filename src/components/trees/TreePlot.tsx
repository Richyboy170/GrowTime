import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import TreeView, { type TreeHealth } from './TreeView';
import { COLORS, SPACING, FONT_SIZE } from '../../constants/theme';
import type { TreeState, TrackedApp } from '../../types';
import { GROWTH_STAGES } from '../../types';

interface TreePlotProps {
  treeState: TreeState;
  trackedApp: TrackedApp;
  health: TreeHealth;
  size: 'small' | 'medium' | 'large';
  onPress: () => void;
}

function getProgressToNext(totalPoints: number): number {
  const currentStageIndex = GROWTH_STAGES.reduce(
    (acc, s) => (totalPoints >= s.pointsRequired ? s.stage : acc),
    0 as number
  );
  if (currentStageIndex >= 5) return 1;
  const current = GROWTH_STAGES[currentStageIndex];
  const next = GROWTH_STAGES[currentStageIndex + 1];
  const pointsIntoStage = totalPoints - current.pointsRequired;
  const pointsNeeded = next.pointsRequired - current.pointsRequired;
  return Math.min(1, Math.max(0, pointsIntoStage / pointsNeeded));
}

const PLOT_SIZES = {
  small: { width: 100, padding: SPACING.xs },
  medium: { width: 140, padding: SPACING.sm },
  large: { width: 190, padding: SPACING.md },
} as const;

export default function TreePlot({ treeState, trackedApp, health, size, onPress }: TreePlotProps) {
  const plotConfig = PLOT_SIZES[size];
  const progress = getProgressToNext(treeState.totalGrowthPoints);
  const stageName = GROWTH_STAGES[treeState.currentStage]?.name ?? 'Seed';

  return (
    <Animated.View entering={FadeIn.duration(400)}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.container,
          {
            width: plotConfig.width,
            padding: plotConfig.padding,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        {/* Tree */}
        <View style={styles.treeArea}>
          <TreeView
            stage={treeState.currentStage}
            species={trackedApp.treeSpecies}
            health={health}
            size={size}
            animated
          />
        </View>

        {/* Ground line */}
        <View style={[styles.ground, { width: plotConfig.width * 0.8 }]} />

        {/* Label row */}
        <View style={styles.labelRow}>
          <Text style={styles.emoji}>{trackedApp.iconEmoji}</Text>
          <Text style={styles.appName} numberOfLines={1}>
            {trackedApp.name}
          </Text>
        </View>

        {/* Stage name */}
        <Text style={styles.stageName}>{stageName}</Text>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(progress * 100)}%`,
                backgroundColor: trackedApp.iconColor || COLORS.primaryGreen,
              },
            ]}
          />
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginHorizontal: SPACING.xs,
    marginBottom: SPACING.sm,
  },
  treeArea: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    minHeight: 80,
  },
  ground: {
    height: 2,
    backgroundColor: COLORS.earthBrown,
    borderRadius: 1,
    marginTop: SPACING.xs,
    opacity: 0.5,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.xs,
    gap: 4,
  },
  emoji: {
    fontSize: FONT_SIZE.sm,
  },
  appName: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.gray800,
    maxWidth: 80,
  },
  stageName: {
    fontSize: FONT_SIZE.xs - 1,
    color: COLORS.gray600,
    marginTop: 2,
  },
  progressTrack: {
    width: '80%',
    height: 4,
    backgroundColor: COLORS.gray200,
    borderRadius: 2,
    marginTop: SPACING.xs,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
});
