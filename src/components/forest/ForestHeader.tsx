import React from 'react';
import { View, Text, StyleSheet, TextInput, Pressable } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { COLORS, SPACING, FONT_SIZE } from '../../constants/theme';

interface ForestHeaderProps {
  forestName: string;
  totalTrees: number;
  currentStreak: number;
  todayPoints: number;
  onNameChange?: (name: string) => void;
  editable?: boolean;
}

function StatBadge({
  label,
  value,
  emoji,
  delay,
}: {
  label: string;
  value: string | number;
  emoji: string;
  delay: number;
}) {
  return (
    <Animated.View entering={FadeInDown.delay(delay).duration(400)} style={styles.statBadge}>
      <Text style={styles.statEmoji}>{emoji}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Animated.View>
  );
}

export default function ForestHeader({
  forestName,
  totalTrees,
  currentStreak,
  todayPoints,
  onNameChange,
  editable = false,
}: ForestHeaderProps) {
  return (
    <Animated.View entering={FadeInDown.duration(500)} style={styles.container}>
      {/* Forest name */}
      <View style={styles.nameRow}>
        {editable && onNameChange ? (
          <TextInput
            style={styles.forestNameInput}
            value={forestName}
            onChangeText={onNameChange}
            placeholder="My Forest"
            placeholderTextColor={COLORS.gray400}
            maxLength={30}
          />
        ) : (
          <Text style={styles.forestName}>{forestName || 'My Forest'}</Text>
        )}
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatBadge emoji="🌳" value={totalTrees} label="Trees" delay={100} />
        <View style={styles.statDivider} />
        <StatBadge
          emoji="🔥"
          value={currentStreak}
          label={currentStreak === 1 ? 'Day' : 'Days'}
          delay={200}
        />
        <View style={styles.statDivider} />
        <StatBadge emoji="✨" value={Math.round(todayPoints)} label="Today" delay={300} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
    borderRadius: 16,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  nameRow: {
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  forestName: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '800',
    color: COLORS.darkForest,
    letterSpacing: 0.3,
  },
  forestNameInput: {
    fontSize: FONT_SIZE.xl,
    fontWeight: '800',
    color: COLORS.darkForest,
    letterSpacing: 0.3,
    textAlign: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.gray200,
    paddingBottom: 2,
    minWidth: 120,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  statBadge: {
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
  },
  statEmoji: {
    fontSize: 20,
    marginBottom: 2,
  },
  statValue: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.gray800,
  },
  statLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray600,
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.gray200,
  },
});
