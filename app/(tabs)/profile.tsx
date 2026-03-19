import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { COLORS, SPACING, FONT_SIZE } from '../../src/constants/theme';
import { useForestStore } from '../../src/store/forestStore';
import { useUserStore } from '../../src/store/userStore';
import { Card, Button, AppIcon } from '../../src/components/common';
import { AppPicker } from '../../src/components/logging';
import { BADGE_DEFINITIONS } from '../../src/engine';
import { successHaptic, mediumTap } from '../../src/utils/haptics';
import type { BadgeType } from '../../src/types';

const ALL_BADGE_TYPES: BadgeType[] = [
  'first_tree', 'five_trees', 'ten_trees',
  'streak_7', 'streak_30', 'streak_100',
  'grand_tree', 'early_bird', 'night_owl', 'balanced',
];

export default function ProfileScreen() {
  const { trackedApps, loadForest, removeTrackedApp, addTrackedApp } = useForestStore();
  const { profile, badges, loadProfile, updateForestName } = useUserStore();

  const [pickerVisible, setPickerVisible] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');

  useEffect(() => {
    loadProfile();
    loadForest();
  }, []);

  useEffect(() => {
    if (profile) setNameInput(profile.forestName);
  }, [profile?.forestName]);

  const earnedTypes = new Set(badges.map((b) => b.type));

  const handleSaveName = async () => {
    if (nameInput.trim()) {
      await updateForestName(nameInput.trim());
      successHaptic();
    }
    setEditingName(false);
  };

  const handleDeleteApp = (appId: string, appName: string) => {
    Alert.alert(
      'Remove App',
      `Remove ${appName} and its tree from your forest?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await removeTrackedApp(appId);
            mediumTap();
          },
        },
      ]
    );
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

  const totalPoints = useForestStore
    .getState()
    .trees.reduce((sum, t) => sum + t.totalGrowthPoints, 0);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Profile</Text>

        {/* Forest Name */}
        <Card style={styles.nameCard}>
          {editingName ? (
            <View style={styles.nameEditRow}>
              <TextInput
                style={styles.nameInput}
                value={nameInput}
                onChangeText={setNameInput}
                autoFocus
                onSubmitEditing={handleSaveName}
                returnKeyType="done"
              />
              <Button title="Save" onPress={handleSaveName} variant="ghost" />
            </View>
          ) : (
            <TouchableOpacity
              style={styles.nameRow}
              onPress={() => setEditingName(true)}
            >
              <Text style={styles.forestName}>
                🌲 {profile?.forestName ?? 'My Forest'}
              </Text>
              <Text style={styles.editHint}>Tap to edit</Text>
            </TouchableOpacity>
          )}
        </Card>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{profile?.totalTrees ?? 0}</Text>
            <Text style={styles.statLabel}>Trees</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{profile?.streakCount ?? 0}</Text>
            <Text style={styles.statLabel}>Streak</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{profile?.longestStreak ?? 0}</Text>
            <Text style={styles.statLabel}>Best</Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={styles.statValue}>{Math.round(totalPoints)}</Text>
            <Text style={styles.statLabel}>Points</Text>
          </Card>
        </View>

        {/* Manage Apps */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tracked Apps</Text>
            <Button
              title="+ Add"
              onPress={() => setPickerVisible(true)}
              variant="ghost"
            />
          </View>
          {trackedApps.length === 0 ? (
            <Card style={styles.emptyApps}>
              <Text style={styles.emptyText}>No apps tracked yet</Text>
            </Card>
          ) : (
            trackedApps.map((app, idx) => (
              <Animated.View
                key={app.id}
                entering={FadeInDown.delay(idx * 40)}
              >
                <Card style={styles.appCard}>
                  <View style={styles.appRow}>
                    <AppIcon
                      emoji={app.iconEmoji}
                      color={app.iconColor}
                      size={36}
                    />
                    <View style={styles.appInfo}>
                      <Text style={styles.appName}>{app.name}</Text>
                      <Text style={styles.appSpecies}>{app.treeSpecies}</Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => handleDeleteApp(app.id, app.name)}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Text style={styles.deleteButton}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              </Animated.View>
            ))
          )}
        </View>

        {/* Achievements */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Achievements</Text>
          <View style={styles.badgeGrid}>
            {ALL_BADGE_TYPES.map((type) => {
              const def = BADGE_DEFINITIONS[type];
              const earned = earnedTypes.has(type);
              return (
                <View
                  key={type}
                  style={[styles.badgeCard, !earned && styles.badgeLocked]}
                >
                  <Text style={[styles.badgeEmoji, !earned && styles.badgeEmojiLocked]}>
                    {def.emoji}
                  </Text>
                  <Text
                    style={[styles.badgeTitle, !earned && styles.badgeTitleLocked]}
                    numberOfLines={1}
                  >
                    {def.title}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <Card>
            <View style={styles.settingRow}>
              <Text style={styles.settingLabel}>Daily Reminder</Text>
              <Switch
                trackColor={{
                  false: COLORS.gray200,
                  true: COLORS.primaryGreen,
                }}
                thumbColor={COLORS.white}
                value={true}
                onValueChange={() => {}}
              />
            </View>
          </Card>
        </View>

        <View style={{ height: SPACING.xxl }} />
      </ScrollView>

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
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  title: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.darkForest,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  nameCard: {
    marginBottom: SPACING.md,
  },
  nameRow: {
    paddingVertical: SPACING.xs,
  },
  forestName: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  editHint: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray400,
    marginTop: 2,
  },
  nameEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameInput: {
    flex: 1,
    fontSize: FONT_SIZE.lg,
    fontWeight: '600',
    color: COLORS.gray800,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primaryGreen,
    paddingVertical: SPACING.xs,
    marginRight: SPACING.sm,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm + 4,
  },
  statValue: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  statLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray600,
    marginTop: 2,
  },
  section: {
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.darkForest,
    marginBottom: SPACING.sm,
  },
  appCard: {
    marginBottom: SPACING.sm,
  },
  appRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  appInfo: {
    flex: 1,
    marginLeft: SPACING.sm + 4,
  },
  appName: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.gray800,
  },
  appSpecies: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray400,
    textTransform: 'capitalize',
    marginTop: 1,
  },
  deleteButton: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.dangerRed,
    fontWeight: '600',
  },
  emptyApps: {
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  emptyText: {
    fontSize: FONT_SIZE.md,
    color: COLORS.gray400,
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  badgeCard: {
    width: '30%',
    backgroundColor: COLORS.white,
    borderRadius: 12,
    padding: SPACING.sm + 2,
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 1,
  },
  badgeLocked: {
    opacity: 0.4,
  },
  badgeEmoji: {
    fontSize: 28,
    marginBottom: SPACING.xs,
  },
  badgeEmojiLocked: {
    // grayscale not available in RN, using opacity
  },
  badgeTitle: {
    fontSize: FONT_SIZE.xs,
    fontWeight: '600',
    color: COLORS.gray800,
    textAlign: 'center',
  },
  badgeTitleLocked: {
    color: COLORS.gray400,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  settingLabel: {
    fontSize: FONT_SIZE.md,
    color: COLORS.gray800,
  },
});
