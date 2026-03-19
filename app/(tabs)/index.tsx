import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, FONT_SIZE } from '../../src/constants/theme';
import { useForestStore } from '../../src/store/forestStore';
import { useUserStore } from '../../src/store/userStore';
import ForestView from '../../src/components/forest/ForestView';
import ForestHeader from '../../src/components/forest/ForestHeader';
import GrowthAnimation from '../../src/components/trees/GrowthAnimation';
import { EmptyState } from '../../src/components/common';
import { AppPicker } from '../../src/components/logging';
import { getTreeHealth } from '../../src/engine';
import { GROWTH_STAGES } from '../../src/types';
import type { TreeHealth } from '../../src/components/trees/TreeView';
import type { TreeStage } from '../../src/types';
import { successHaptic } from '../../src/utils/haptics';
import { scheduleMilestoneNotification } from '../../src/utils/notifications';

export default function ForestScreen() {
  const router = useRouter();
  const {
    trees,
    trackedApps,
    isLoading,
    loadForest,
    addTrackedApp,
    refreshTodayPoints,
  } = useForestStore();
  const {
    profile,
    loadProfile,
    getTodaySummary,
    todaySummary,
    checkAndAwardBadges,
  } = useUserStore();

  const [refreshing, setRefreshing] = useState(false);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [levelUpInfo, setLevelUpInfo] = useState<{
    treeName: string;
    stageName: string;
  } | null>(null);

  // Track previous stages to detect level-ups
  const prevStagesRef = useRef<Map<string, number>>(new Map());

  const activeApps = trackedApps.filter((a) => a.isActive);

  // Calculate health for each tree
  const healthMap: Record<string, TreeHealth> = {};
  for (const tree of trees) {
    healthMap[tree.trackedAppId] = getTreeHealth(tree.todayPoints) as TreeHealth;
  }

  // Detect level-ups by comparing current stages to previous
  useEffect(() => {
    const prevStages = prevStagesRef.current;
    for (const tree of trees) {
      const prevStage = prevStages.get(tree.trackedAppId);
      if (prevStage !== undefined && tree.currentStage > prevStage) {
        const app = trackedApps.find((a) => a.id === tree.trackedAppId);
        const stageName =
          GROWTH_STAGES[tree.currentStage]?.name ?? 'Unknown';
        if (app) {
          setLevelUpInfo({ treeName: app.name, stageName });
          // Schedule a milestone notification
          scheduleMilestoneNotification(app.name, stageName, 1).catch(
            () => {}
          );
        }
      }
      prevStages.set(tree.trackedAppId, tree.currentStage);
    }
  }, [trees, trackedApps]);

  // Initial badge check on mount
  useEffect(() => {
    if (trees.length > 0 && profile) {
      const treesAtStage = new Map<TreeStage, number>();
      const allStages: TreeStage[] = [];
      for (const tree of trees) {
        const count = treesAtStage.get(tree.currentStage) ?? 0;
        treesAtStage.set(tree.currentStage, count + 1);
        allStages.push(tree.currentStage);
      }

      checkAndAwardBadges({
        totalTrees: trackedApps.length,
        treesAtStage,
        currentStreak: profile.streakCount,
        longestStreak: profile.longestStreak,
        totalRecords: 0,
        allStages,
      }).catch(() => {});
    }
  }, [trees.length, profile?.streakCount]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadForest(),
        loadProfile(),
        refreshTodayPoints(),
        getTodaySummary(),
      ]);
    } catch {}
    setRefreshing(false);
  }, [loadForest, loadProfile, refreshTodayPoints, getTodaySummary]);

  const handleTreePress = (appId: string) => {
    router.push({ pathname: '/tree-detail', params: { appId } });
  };

  const handleAddApp = async (app: {
    name: string;
    emoji: string;
    color: string;
    species: string;
  }) => {
    await addTrackedApp({
      name: app.name,
      iconEmoji: app.emoji,
      iconColor: app.color,
      treeSpecies: app.species as any,
    });
    successHaptic();
  };

  // Empty state
  if (!isLoading && activeApps.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          emoji="🌱"
          title="Plant Your First Tree"
          subtitle="Add an app to track and watch your forest grow!"
          actionLabel="Add Your First App"
          onAction={() => setPickerVisible(true)}
        />
        <AppPicker
          visible={pickerVisible}
          onClose={() => setPickerVisible(false)}
          onSelectApp={handleAddApp}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.flex}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primaryGreen}
            colors={[COLORS.primaryGreen]}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Header with stats */}
        <ForestHeader
          forestName={profile?.forestName ?? 'My Forest'}
          totalTrees={activeApps.length}
          currentStreak={profile?.streakCount ?? 0}
          todayPoints={todaySummary.totalPoints}
        />

        {/* Forest view fills remaining space */}
        <View style={styles.forestContainer}>
          <ForestView
            trees={trees}
            apps={trackedApps}
            onTreePress={handleTreePress}
            healthMap={healthMap}
          />
        </View>
      </ScrollView>

      {/* Floating add button */}
      <Animated.View entering={FadeInUp.delay(600).duration(400)}>
        <TouchableOpacity
          style={styles.fab}
          onPress={() => setPickerVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      </Animated.View>

      {/* Growth animation overlay */}
      {levelUpInfo && (
        <GrowthAnimation
          treeName={levelUpInfo.treeName}
          stageName={levelUpInfo.stageName}
          onDismiss={() => setLevelUpInfo(null)}
        />
      )}

      {/* App picker modal */}
      <AppPicker
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onSelectApp={handleAddApp}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  flex: {
    flex: 1,
  },
  forestContainer: {
    flex: 1,
    minHeight: 400,
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    fontSize: 28,
    fontWeight: '600',
    color: COLORS.white,
    marginTop: -2,
  },
});
