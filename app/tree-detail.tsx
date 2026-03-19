import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { COLORS, SPACING, FONT_SIZE, TREE_COLORS } from '../src/constants/theme';
import { useForestStore } from '../src/store/forestStore';
import { Card, ProgressBar } from '../src/components/common';
import { BarChart } from '../src/components/charts';
import TreeView from '../src/components/trees/TreeView';
import {
  getProgressToNextStage,
  getTreeHealth,
  calculateGrowthPoints,
} from '../src/engine';
import { getRecordsByApp } from '../src/db/database';
import { GROWTH_STAGES } from '../src/types';
import type { GrowthRecord } from '../src/types';
import type { TreeHealth } from '../src/components/trees/TreeView';
import { formatMinutes, formatDate, getWeekDates } from '../src/utils/dateUtils';

export default function TreeDetailScreen() {
  const { appId } = useLocalSearchParams<{ appId: string }>();
  const router = useRouter();
  const { trackedApps, trees } = useForestStore();
  const [records, setRecords] = useState<GrowthRecord[]>([]);

  const app = trackedApps.find((a) => a.id === appId);
  const tree = trees.find((t) => t.trackedAppId === appId);

  useEffect(() => {
    if (appId) {
      getRecordsByApp(appId).then(setRecords).catch(console.error);
    }
  }, [appId]);

  if (!app || !tree) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centered}>
          <Text style={styles.errorText}>Tree not found</Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.backLink}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const progress = getProgressToNextStage(tree.totalGrowthPoints);
  const health = getTreeHealth(tree.todayPoints > 0 ? tree.todayPoints : 0);
  const stageName = GROWTH_STAGES[tree.currentStage]?.name ?? 'Unknown';
  const nextStageName = progress.next !== null
    ? GROWTH_STAGES[progress.next]?.name
    : null;
  const treeColor = TREE_COLORS[app.treeSpecies] ?? COLORS.primaryGreen;

  // Chart data: last 7 days
  const weekDates = getWeekDates();
  const recordsByDate = new Map<string, number>();
  for (const r of records) {
    recordsByDate.set(r.date, (recordsByDate.get(r.date) ?? 0) + r.pointsEarned);
  }
  const chartData = weekDates.map((date) => ({
    label: date.slice(5).replace('-', '/'),
    value: recordsByDate.get(date) ?? 0,
    color: treeColor,
  }));

  const totalDays = new Set(records.map((r) => r.date)).size;
  const avgMinutes = records.length > 0
    ? records.reduce((sum, r) => sum + r.minutesUsed, 0) / totalDays
    : 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Close button */}
        <TouchableOpacity
          style={styles.closeButton}
          onPress={() => router.back()}
        >
          <Text style={styles.closeText}>Done</Text>
        </TouchableOpacity>

        {/* Tree Display */}
        <Animated.View entering={FadeInUp.duration(500)} style={styles.treeSection}>
          <View style={styles.treeViewContainer}>
            <TreeView
              stage={tree.currentStage}
              species={app.treeSpecies}
              health={health as TreeHealth}
              size="large"
              animated
            />
          </View>
          <Text style={styles.appName}>{app.iconEmoji} {app.name}</Text>
          <Text style={styles.species}>{app.treeSpecies} tree</Text>
          <View style={styles.healthBadge}>
            <Text style={[styles.healthText, { color: healthColor(health) }]}>
              {health}
            </Text>
          </View>
        </Animated.View>

        {/* Stage Progress */}
        <Animated.View entering={FadeInDown.delay(100)}>
          <Card style={styles.stageCard}>
            <View style={styles.stageHeader}>
              <Text style={styles.stageLabel}>Stage {tree.currentStage}: {stageName}</Text>
              {nextStageName && (
                <Text style={styles.nextStage}>Next: {nextStageName}</Text>
              )}
            </View>
            <ProgressBar
              progress={progress.progress}
              color={treeColor}
              height={8}
            />
            <Text style={styles.progressText}>
              {progress.next !== null
                ? `${progress.pointsNeeded.toFixed(0)} pts to next stage`
                : 'Max stage reached!'}
            </Text>
          </Card>
        </Animated.View>

        {/* Stats */}
        <Animated.View entering={FadeInDown.delay(200)}>
          <View style={styles.statsRow}>
            <Card style={styles.miniStat}>
              <Text style={styles.miniStatValue}>
                {tree.totalGrowthPoints.toFixed(0)}
              </Text>
              <Text style={styles.miniStatLabel}>Total Points</Text>
            </Card>
            <Card style={styles.miniStat}>
              <Text style={styles.miniStatValue}>{totalDays}</Text>
              <Text style={styles.miniStatLabel}>Days Tracked</Text>
            </Card>
            <Card style={styles.miniStat}>
              <Text style={styles.miniStatValue}>
                {formatMinutes(avgMinutes)}
              </Text>
              <Text style={styles.miniStatLabel}>Avg/Day</Text>
            </Card>
          </View>
        </Animated.View>

        {/* Growth Chart */}
        <Animated.View entering={FadeInDown.delay(300)}>
          <Card style={styles.chartCard}>
            <Text style={styles.chartTitle}>Last 7 Days</Text>
            <BarChart data={chartData} height={100} barWidth={36} />
          </Card>
        </Animated.View>

        {/* Quick Actions */}
        <Animated.View entering={FadeInDown.delay(400)}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => router.navigate('/(tabs)/log')}
          >
            <Text style={styles.actionText}>📝 Log Time for {app.name}</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function healthColor(health: string): string {
  switch (health) {
    case 'thriving': return COLORS.primaryGreen;
    case 'healthy': return COLORS.primaryGreen;
    case 'okay': return COLORS.accentGold;
    case 'stressed': return COLORS.warningAmber;
    case 'wilting': return COLORS.dangerRed;
    default: return COLORS.gray600;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: FONT_SIZE.lg,
    color: COLORS.gray600,
    marginBottom: SPACING.md,
  },
  backLink: {
    fontSize: FONT_SIZE.md,
    color: COLORS.primaryGreen,
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xxl + 20,
  },
  closeButton: {
    alignSelf: 'flex-end',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.sm,
  },
  closeText: {
    fontSize: FONT_SIZE.md,
    color: COLORS.primaryGreen,
    fontWeight: '700',
  },
  treeSection: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  treeViewContainer: {
    height: 200,
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: SPACING.sm,
  },
  appName: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  species: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.gray600,
    textTransform: 'capitalize',
    marginTop: 2,
  },
  healthBadge: {
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: 12,
    backgroundColor: COLORS.white,
  },
  healthText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  stageCard: {
    marginBottom: SPACING.md,
  },
  stageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  stageLabel: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.gray800,
  },
  nextStage: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.gray400,
  },
  progressText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray600,
    marginTop: SPACING.xs,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  miniStat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm + 4,
  },
  miniStatValue: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  miniStatLabel: {
    fontSize: 10,
    color: COLORS.gray600,
    marginTop: 2,
    textAlign: 'center',
  },
  chartCard: {
    marginBottom: SPACING.md,
  },
  chartTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.gray800,
    marginBottom: SPACING.sm,
  },
  actionButton: {
    backgroundColor: COLORS.lightGreen,
    padding: SPACING.md,
    borderRadius: 14,
    alignItems: 'center',
  },
  actionText: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
});
