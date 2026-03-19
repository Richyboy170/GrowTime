import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  FadeInDown,
} from 'react-native-reanimated';
import { COLORS, SPACING, FONT_SIZE } from '../../src/constants/theme';
import { useForestStore } from '../../src/store/forestStore';
import { useTimerStore } from '../../src/store/timerStore';
import { calculateGrowthPoints } from '../../src/engine';
import { useUserStore } from '../../src/store/userStore';
import { Card, Button, EmptyState } from '../../src/components/common';
import { successHaptic, mediumTap } from '../../src/utils/haptics';
import { formatTime, formatMinutes } from '../../src/utils/dateUtils';
import { scheduleMilestoneNotification } from '../../src/utils/notifications';
import { getSessionsByDate } from '../../src/db/database';
import { GROWTH_STAGES } from '../../src/types';
import type { TimerSession, TreeStage } from '../../src/types';

const RING_SIZE = 220;
const RING_STROKE = 10;

export default function TimerScreen() {
  const { trackedApps, updateTreeGrowth } = useForestStore();
  const {
    activeSession,
    elapsedSeconds,
    isRunning,
    startTimer,
    pauseTimer,
    resumeTimer,
    stopTimer,
    tick,
    restoreSession,
  } = useTimerStore();

  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [todaySessions, setTodaySessions] = useState<TimerSession[]>([]);

  const activeApps = trackedApps.filter((a) => a.isActive);

  const loadSessions = useCallback(async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const sessions = await getSessionsByDate(today);
      setTodaySessions(sessions);
    } catch {}
  }, []);

  useEffect(() => {
    restoreSession();
    loadSessions();
  }, []);

  useEffect(() => {
    if (activeSession && !selectedAppId) {
      setSelectedAppId(activeSession.trackedAppId);
    }
  }, [activeSession]);

  // Tick interval
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        tick();
      }, 1000);
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isRunning, tick]);

  const progress = useSharedValue(0);
  const TARGET_SECONDS = 30 * 60; // 30 min target

  useEffect(() => {
    const p = Math.min(elapsedSeconds / TARGET_SECONDS, 1);
    progress.value = withTiming(p, { duration: 300 });
  }, [elapsedSeconds]);

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${progress.value * 360}deg` }],
  }));

  const elapsedFormatted = formatTime(elapsedSeconds);
  const currentMinutes = elapsedSeconds / 60;
  const estimatedPoints = calculateGrowthPoints(currentMinutes);

  const handleStart = async () => {
    if (!selectedAppId) {
      Alert.alert('Select an app', 'Choose which app you want to time.');
      return;
    }
    mediumTap();
    await startTimer(selectedAppId);
  };

  const handleStop = useCallback(async () => {
    // Capture previous stage
    const prevTree = useForestStore.getState().trees.find(
      (t) => t.trackedAppId === activeSession?.trackedAppId
    );
    const prevStage = prevTree?.currentStage ?? 0;

    const result = await stopTimer();
    if (result && result.minutes > 0) {
      const points = calculateGrowthPoints(result.minutes);
      const updatedTree = await updateTreeGrowth(result.session.trackedAppId, points);

      // Check for level-up
      if (updatedTree && updatedTree.currentStage > prevStage) {
        const app = trackedApps.find((a) => a.id === result.session.trackedAppId);
        const stageName = GROWTH_STAGES[updatedTree.currentStage]?.name ?? 'Unknown';
        if (app) {
          scheduleMilestoneNotification(app.name, stageName, 1).catch(() => {});
        }
      }

      // Update streak and check badges
      const { updateStreak, checkAndAwardBadges } = useUserStore.getState();
      await updateStreak();
      const { trees, trackedApps: allApps } = useForestStore.getState();
      const profile = useUserStore.getState().profile;
      if (profile) {
        const treesAtStage = new Map<TreeStage, number>();
        const allStages: TreeStage[] = [];
        for (const tree of trees) {
          const count = treesAtStage.get(tree.currentStage) ?? 0;
          treesAtStage.set(tree.currentStage, count + 1);
          allStages.push(tree.currentStage);
        }
        await checkAndAwardBadges({
          totalTrees: allApps.filter((a) => a.isActive).length,
          treesAtStage,
          currentStreak: profile.streakCount,
          longestStreak: profile.longestStreak,
          totalRecords: 0,
          allStages,
        });
      }

      successHaptic();
      Alert.alert(
        'Session Complete',
        `${result.minutes} min logged = ${points.toFixed(1)} growth points!`
      );
    }
    loadSessions();
  }, [stopTimer, updateTreeGrowth, activeSession, trackedApps, loadSessions]);

  const selectedApp = activeApps.find((a) => a.id === selectedAppId);

  if (activeApps.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <EmptyState
          emoji="⏱️"
          title="No Apps to Time"
          subtitle="Add tracked apps first from the Profile tab."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Focus Timer</Text>

        {/* App Selector */}
        {!activeSession && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.appSelector}
            contentContainerStyle={styles.appSelectorContent}
          >
            {activeApps.map((app) => (
              <TouchableOpacity
                key={app.id}
                style={[
                  styles.appChip,
                  selectedAppId === app.id && styles.appChipActive,
                ]}
                onPress={() => { setSelectedAppId(app.id); lightTapSafe(); }}
              >
                <Text style={styles.appChipEmoji}>{app.iconEmoji}</Text>
                <Text
                  style={[
                    styles.appChipName,
                    selectedAppId === app.id && styles.appChipNameActive,
                  ]}
                  numberOfLines={1}
                >
                  {app.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* Timer Ring */}
        <View style={styles.ringContainer}>
          <View style={styles.ringOuter}>
            <View style={styles.ringTrack} />
            <Animated.View
              style={[styles.ringProgress, ringStyle]}
            />
            <View style={styles.ringCenter}>
              <Text style={styles.timerText}>{elapsedFormatted}</Text>
              {selectedApp && (
                <Text style={styles.timerApp}>
                  {selectedApp.iconEmoji} {selectedApp.name}
                </Text>
              )}
              <Text style={styles.timerPoints}>
                ~{estimatedPoints.toFixed(1)} pts
              </Text>
            </View>
          </View>
        </View>

        {/* Controls */}
        <View style={styles.controls}>
          {!activeSession ? (
            <Button
              title="Start Timer"
              onPress={handleStart}
              disabled={!selectedAppId}
            />
          ) : (
            <View style={styles.controlRow}>
              {isRunning ? (
                <Button
                  title="Pause"
                  onPress={() => { mediumTap(); pauseTimer(); }}
                  variant="secondary"
                  style={styles.controlButton}
                />
              ) : (
                <Button
                  title="Resume"
                  onPress={() => { mediumTap(); resumeTimer(); }}
                  variant="secondary"
                  style={styles.controlButton}
                />
              )}
              <Button
                title="Stop"
                onPress={handleStop}
                style={styles.controlButton}
              />
            </View>
          )}
        </View>

        {/* Today's Sessions */}
        {todaySessions.length > 0 && (
          <View style={styles.sessionsSection}>
            <Text style={styles.sessionsTitle}>Today's Sessions</Text>
            {todaySessions
              .filter((s: TimerSession) => !s.isActive)
              .map((session: TimerSession, idx: number) => {
                const app = activeApps.find(
                  (a) => a.id === session.trackedAppId
                );
                return (
                  <Animated.View
                    key={session.id}
                    entering={FadeInDown.delay(idx * 40)}
                  >
                    <Card style={styles.sessionCard}>
                      <View style={styles.sessionRow}>
                        <Text style={styles.sessionEmoji}>
                          {app?.iconEmoji ?? '📱'}
                        </Text>
                        <View style={styles.sessionInfo}>
                          <Text style={styles.sessionName}>
                            {app?.name ?? 'Unknown'}
                          </Text>
                          <Text style={styles.sessionTime}>
                            {formatMinutes(session.minutes)}
                          </Text>
                        </View>
                        <Text style={styles.sessionPoints}>
                          +{calculateGrowthPoints(session.minutes).toFixed(1)} pts
                        </Text>
                      </View>
                    </Card>
                  </Animated.View>
                );
              })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function lightTapSafe() {
  try {
    require('../../src/utils/haptics').lightTap();
  } catch {}
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.offWhite,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xxl + 20,
  },
  title: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.darkForest,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  appSelector: {
    maxHeight: 50,
    marginBottom: SPACING.lg,
  },
  appSelectorContent: {
    gap: SPACING.sm,
    paddingRight: SPACING.md,
  },
  appChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    borderWidth: 2,
    borderColor: COLORS.gray200,
    marginRight: SPACING.sm,
  },
  appChipActive: {
    borderColor: COLORS.primaryGreen,
    backgroundColor: COLORS.lightGreen,
  },
  appChipEmoji: {
    fontSize: 18,
    marginRight: SPACING.xs + 2,
  },
  appChipName: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.gray600,
    maxWidth: 100,
  },
  appChipNameActive: {
    color: COLORS.darkForest,
  },
  ringContainer: {
    alignItems: 'center',
    marginVertical: SPACING.xl,
  },
  ringOuter: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringTrack: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: RING_STROKE,
    borderColor: COLORS.gray200,
  },
  ringProgress: {
    position: 'absolute',
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: RING_STROKE,
    borderColor: COLORS.primaryGreen,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
  },
  ringCenter: {
    alignItems: 'center',
  },
  timerText: {
    fontSize: 48,
    fontWeight: '700',
    color: COLORS.darkForest,
    fontVariant: ['tabular-nums'],
  },
  timerApp: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.gray600,
    marginTop: SPACING.xs,
  },
  timerPoints: {
    fontSize: FONT_SIZE.md,
    color: COLORS.primaryGreen,
    fontWeight: '600',
    marginTop: SPACING.xs,
  },
  controls: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  controlRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  controlButton: {
    flex: 1,
  },
  sessionsSection: {
    marginTop: SPACING.md,
  },
  sessionsTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.darkForest,
    marginBottom: SPACING.sm,
  },
  sessionCard: {
    marginBottom: SPACING.sm,
  },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sessionEmoji: {
    fontSize: 24,
    marginRight: SPACING.sm,
  },
  sessionInfo: {
    flex: 1,
  },
  sessionName: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.gray800,
  },
  sessionTime: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.gray600,
  },
  sessionPoints: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.primaryGreen,
  },
});
