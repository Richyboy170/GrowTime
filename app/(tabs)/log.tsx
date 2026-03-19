import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, FONT_SIZE } from '../../src/constants/theme';
import { useForestStore } from '../../src/store/forestStore';
import { useLogStore } from '../../src/store/logStore';
import { useUserStore } from '../../src/store/userStore';
import { calculateGrowthPoints } from '../../src/engine';
import { AppIcon, Card, Button, EmptyState } from '../../src/components/common';
import { AppPicker } from '../../src/components/logging';
import { successHaptic, lightTap } from '../../src/utils/haptics';
import { formatMinutes, getToday, formatDate } from '../../src/utils/dateUtils';
import { scheduleMilestoneNotification } from '../../src/utils/notifications';
import { GROWTH_STAGES } from '../../src/types';
import type { TreeStage } from '../../src/types';

const QUICK_MINUTES = [15, 30, 60, 90];

export default function LogScreen() {
  const router = useRouter();
  const { trackedApps, loadForest, updateTreeGrowth } = useForestStore();
  const { todayLogs, setMinutes, saveDayLog, isSaving, loadTodayLogs } = useLogStore();
  const [pickerVisible, setPickerVisible] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadForest();
    loadTodayLogs();
  }, []);

  const activeApps = trackedApps.filter((a) => a.isActive);

  const getMinutesForApp = (appId: string): number => {
    return todayLogs.get(appId) ?? 0;
  };

  const handleQuickTap = (appId: string, mins: number) => {
    lightTap();
    setMinutes(appId, mins);
  };

  const handleSliderChange = (appId: string, value: number) => {
    setMinutes(appId, value);
  };

  const handleSave = useCallback(async () => {
    try {
      // Capture current stages before updating
      const { trees } = useForestStore.getState();
      const prevStages = new Map(trees.map((t) => [t.trackedAppId, t.currentStage]));

      const records = await saveDayLog(calculateGrowthPoints);
      // Update tree growth for each record
      for (const record of records) {
        const updatedTree = await updateTreeGrowth(record.trackedAppId, record.pointsEarned);
        // Check for level-up and schedule notification
        if (updatedTree) {
          const prevStage = prevStages.get(record.trackedAppId) ?? 0;
          if (updatedTree.currentStage > prevStage) {
            const app = trackedApps.find((a) => a.id === record.trackedAppId);
            const stageName = GROWTH_STAGES[updatedTree.currentStage]?.name ?? 'Unknown';
            if (app) {
              scheduleMilestoneNotification(app.name, stageName, 1).catch(() => {});
            }
          }
        }
      }

      // Update streak
      const { updateStreak, checkAndAwardBadges, profile } = useUserStore.getState();
      await updateStreak();

      // Check badges
      const { trees: updatedTrees, trackedApps: allApps } = useForestStore.getState();
      const updatedProfile = useUserStore.getState().profile;
      if (updatedProfile) {
        const treesAtStage = new Map<TreeStage, number>();
        const allStages: TreeStage[] = [];
        for (const tree of updatedTrees) {
          const count = treesAtStage.get(tree.currentStage) ?? 0;
          treesAtStage.set(tree.currentStage, count + 1);
          allStages.push(tree.currentStage);
        }
        await checkAndAwardBadges({
          totalTrees: allApps.filter((a) => a.isActive).length,
          treesAtStage,
          currentStreak: updatedProfile.streakCount,
          longestStreak: updatedProfile.longestStreak,
          totalRecords: records.length,
          allStages,
        });
      }

      successHaptic();
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        router.navigate('/(tabs)/');
      }, 1500);
    } catch (error) {
      Alert.alert('Error', 'Failed to save log. Please try again.');
    }
  }, [saveDayLog, updateTreeGrowth, trackedApps, router]);

  const hasAnyLogs = Array.from(todayLogs.values()).some((m) => m > 0);

  if (activeApps.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          emoji="🌱"
          title="No Apps Tracked Yet"
          subtitle="Add your first app to start growing trees!"
          actionLabel="Add App"
          onAction={() => setPickerVisible(true)}
        />
        <AppPicker
          visible={pickerVisible}
          onClose={() => setPickerVisible(false)}
          onSelectApp={async (app) => {
            const { addTrackedApp } = useForestStore.getState();
            await addTrackedApp({
              name: app.name,
              iconEmoji: app.emoji,
              iconColor: app.color,
              treeSpecies: app.species,
            });
          }}
        />
      </SafeAreaView>
    );
  }

  if (saved) {
    return (
      <SafeAreaView style={styles.container}>
        <Animated.View entering={FadeInDown} style={styles.savedContainer}>
          <Text style={styles.savedEmoji}>✅</Text>
          <Text style={styles.savedTitle}>Saved!</Text>
          <Text style={styles.savedSubtitle}>Your trees are growing...</Text>
        </Animated.View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Log Today's Usage</Text>
          <Text style={styles.headerDate}>{formatDate(getToday())}</Text>
        </View>

        {activeApps.map((app, index) => {
          const mins = getMinutesForApp(app.id);
          const points = calculateGrowthPoints(mins);

          return (
            <Animated.View
              key={app.id}
              entering={FadeInDown.delay(index * 60).duration(400)}
            >
              <Card style={styles.appCard}>
                <View style={styles.appHeader}>
                  <AppIcon emoji={app.iconEmoji} color={app.iconColor} size={36} />
                  <View style={styles.appHeaderText}>
                    <Text style={styles.appName}>{app.name}</Text>
                    <Text style={styles.pointsPreview}>
                      {mins > 0 ? `${formatMinutes(mins)} = ${points.toFixed(1)} pts` : 'No usage logged'}
                    </Text>
                  </View>
                </View>

                <View style={styles.sliderRow}>
                  <TouchableOpacity
                    onPress={() => handleSliderChange(app.id, Math.max(0, mins - 5))}
                    style={styles.stepButton}
                  >
                    <Text style={styles.stepButtonText}>-</Text>
                  </TouchableOpacity>
                  <View style={styles.sliderValueContainer}>
                    <Text style={styles.sliderValue}>{mins}</Text>
                    <Text style={styles.sliderUnit}>min</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleSliderChange(app.id, Math.min(180, mins + 5))}
                    style={styles.stepButton}
                  >
                    <Text style={styles.stepButtonText}>+</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.quickButtons}>
                  {QUICK_MINUTES.map((q) => (
                    <TouchableOpacity
                      key={q}
                      style={[
                        styles.quickButton,
                        mins === q && styles.quickButtonActive,
                      ]}
                      onPress={() => handleQuickTap(app.id, q)}
                    >
                      <Text
                        style={[
                          styles.quickButtonText,
                          mins === q && styles.quickButtonTextActive,
                        ]}
                      >
                        {q}m
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </Card>
            </Animated.View>
          );
        })}

        <View style={styles.saveContainer}>
          <Button
            title="Save Today's Log"
            onPress={handleSave}
            disabled={!hasAnyLogs}
            loading={isSaving}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xxl + 20,
  },
  header: {
    paddingTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  headerTitle: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  headerDate: {
    fontSize: FONT_SIZE.md,
    color: COLORS.gray600,
    marginTop: SPACING.xs,
  },
  appCard: {
    marginBottom: SPACING.md,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  appHeaderText: {
    marginLeft: SPACING.sm + 4,
    flex: 1,
  },
  appName: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.gray800,
  },
  pointsPreview: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primaryGreen,
    fontWeight: '500',
    marginTop: 2,
  },
  sliderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.lg,
  },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonText: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '600',
    color: COLORS.gray800,
  },
  sliderValueContainer: {
    alignItems: 'center',
    minWidth: 80,
  },
  sliderValue: {
    fontSize: FONT_SIZE.display,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  sliderUnit: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.gray600,
  },
  quickButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  quickButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 20,
    backgroundColor: COLORS.gray100,
  },
  quickButtonActive: {
    backgroundColor: COLORS.primaryGreen,
  },
  quickButtonText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.gray600,
  },
  quickButtonTextActive: {
    color: COLORS.white,
  },
  saveContainer: {
    marginTop: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  savedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  savedEmoji: {
    fontSize: 72,
    marginBottom: SPACING.md,
  },
  savedTitle: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.primaryGreen,
  },
  savedSubtitle: {
    fontSize: FONT_SIZE.md,
    color: COLORS.gray600,
    marginTop: SPACING.sm,
  },
});
