import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { COLORS, SPACING, FONT_SIZE } from '../../src/constants/theme';
import { useUserStore } from '../../src/store/userStore';
import { useForestStore } from '../../src/store/forestStore';
import { Card, EmptyState } from '../../src/components/common';
import { BarChart } from '../../src/components/charts';
import { getRecordsByDateRange } from '../../src/db/database';
import {
  getWeekDates,
  getMonthDates,
  formatDate,
  formatMinutes,
  getToday,
} from '../../src/utils/dateUtils';
import type { GrowthRecord } from '../../src/types';

type TimeRange = 'weekly' | 'monthly';

export default function HistoryScreen() {
  const { profile } = useUserStore();
  const { trackedApps } = useForestStore();
  const [range, setRange] = useState<TimeRange>('weekly');
  const [records, setRecords] = useState<GrowthRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    try {
      const dates = range === 'weekly' ? getWeekDates() : getMonthDates();
      const start = dates[0];
      const end = dates[dates.length - 1];
      const data = await getRecordsByDateRange(start, end);
      setRecords(data);
    } catch (error) {
      console.error('Failed to load records:', error);
    }
    setLoading(false);
  }, [range]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const dates = range === 'weekly' ? getWeekDates() : getMonthDates();

  // Group records by date
  const recordsByDate = new Map<string, GrowthRecord[]>();
  for (const r of records) {
    const existing = recordsByDate.get(r.date) ?? [];
    existing.push(r);
    recordsByDate.set(r.date, existing);
  }

  // Build chart data
  const chartData = dates.map((date) => {
    const dayRecords = recordsByDate.get(date) ?? [];
    const totalPoints = dayRecords.reduce((sum, r) => sum + r.pointsEarned, 0);
    const label = range === 'weekly'
      ? date.slice(5).replace('-', '/')
      : '';
    return {
      label: range === 'weekly' ? label : '',
      value: totalPoints,
      color: totalPoints > 0 ? COLORS.primaryGreen : COLORS.gray200,
    };
  });

  // For monthly, only show every 5th label
  if (range === 'monthly') {
    chartData.forEach((d, i) => {
      d.label = i % 5 === 0 ? dates[i].slice(8) : '';
    });
  }

  const totalPoints = records.reduce((s, r) => s + r.pointsEarned, 0);
  const totalMinutes = records.reduce((s, r) => s + r.minutesUsed, 0);

  // Daily summaries (recent first)
  const dailySummaries = [...dates].reverse()
    .map((date) => {
      const dayRecords = recordsByDate.get(date) ?? [];
      if (dayRecords.length === 0) return null;
      const mins = dayRecords.reduce((s, r) => s + r.minutesUsed, 0);
      const pts = dayRecords.reduce((s, r) => s + r.pointsEarned, 0);
      const appIds = [...new Set(dayRecords.map((r) => r.trackedAppId))];
      return { date, minutes: mins, points: pts, appIds };
    })
    .filter(Boolean) as {
      date: string;
      minutes: number;
      points: number;
      appIds: string[];
    }[];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Growth History</Text>

        {/* Streak Display */}
        <Card style={styles.streakCard}>
          <View style={styles.streakRow}>
            <View style={styles.streakItem}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakValue}>{profile?.streakCount ?? 0}</Text>
              <Text style={styles.streakLabel}>Current Streak</Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakItem}>
              <Text style={styles.streakEmoji}>🏆</Text>
              <Text style={styles.streakValue}>{profile?.longestStreak ?? 0}</Text>
              <Text style={styles.streakLabel}>Longest Streak</Text>
            </View>
          </View>
        </Card>

        {/* Range Tabs */}
        <View style={styles.tabRow}>
          {(['weekly', 'monthly'] as TimeRange[]).map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.tab, range === r && styles.tabActive]}
              onPress={() => setRange(r)}
            >
              <Text
                style={[styles.tabText, range === r && styles.tabTextActive]}
              >
                {r === 'weekly' ? 'Weekly' : 'Monthly'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Chart */}
        <Card style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <Text style={styles.chartTitle}>Growth Points</Text>
            <Text style={styles.chartTotal}>
              {totalPoints.toFixed(0)} pts total
            </Text>
          </View>
          {records.length > 0 ? (
            <BarChart
              data={chartData}
              height={120}
              barWidth={range === 'weekly' ? 36 : 10}
            />
          ) : (
            <View style={styles.noData}>
              <Text style={styles.noDataText}>No data yet</Text>
            </View>
          )}
          <View style={styles.chartFooter}>
            <Text style={styles.footerText}>
              Total: {formatMinutes(totalMinutes)} logged
            </Text>
          </View>
        </Card>

        {/* Daily Summaries */}
        {dailySummaries.length > 0 ? (
          <View style={styles.summariesSection}>
            <Text style={styles.sectionTitle}>Daily Breakdown</Text>
            {dailySummaries.map((day, idx) => {
              const dayApps = day.appIds
                .map((id) => trackedApps.find((a) => a.id === id))
                .filter(Boolean);
              return (
                <Animated.View
                  key={day.date}
                  entering={FadeInDown.delay(idx * 40)}
                >
                  <Card style={styles.dayCard}>
                    <View style={styles.dayHeader}>
                      <Text style={styles.dayDate}>{formatDate(day.date)}</Text>
                      <Text style={styles.dayPoints}>
                        +{day.points.toFixed(1)} pts
                      </Text>
                    </View>
                    <Text style={styles.dayMinutes}>
                      {formatMinutes(day.minutes)} logged
                    </Text>
                    <View style={styles.dayApps}>
                      {dayApps.map((app) => (
                        <Text key={app!.id} style={styles.dayAppEmoji}>
                          {app!.iconEmoji}
                        </Text>
                      ))}
                    </View>
                  </Card>
                </Animated.View>
              );
            })}
          </View>
        ) : !loading ? (
          <EmptyState
            emoji="📊"
            title="No History Yet"
            subtitle="Start logging your app usage to see trends here."
          />
        ) : null}
      </ScrollView>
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
    paddingBottom: SPACING.xxl + 20,
  },
  title: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.darkForest,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  streakCard: {
    marginBottom: SPACING.md,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  streakItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
  },
  streakEmoji: {
    fontSize: 28,
    marginBottom: SPACING.xs,
  },
  streakValue: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.darkForest,
  },
  streakLabel: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray600,
    marginTop: 2,
  },
  streakDivider: {
    width: 1,
    height: 50,
    backgroundColor: COLORS.gray200,
  },
  tabRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    backgroundColor: COLORS.gray100,
    borderRadius: 12,
    padding: SPACING.xs,
  },
  tab: {
    flex: 1,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
    borderRadius: 10,
  },
  tabActive: {
    backgroundColor: COLORS.white,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    fontSize: FONT_SIZE.sm,
    fontWeight: '600',
    color: COLORS.gray600,
  },
  tabTextActive: {
    color: COLORS.darkForest,
  },
  chartCard: {
    marginBottom: SPACING.md,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  chartTitle: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.gray800,
  },
  chartTotal: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.primaryGreen,
    fontWeight: '600',
  },
  chartFooter: {
    marginTop: SPACING.sm,
    alignItems: 'center',
  },
  footerText: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray600,
  },
  noData: {
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noDataText: {
    fontSize: FONT_SIZE.md,
    color: COLORS.gray400,
  },
  summariesSection: {
    marginTop: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT_SIZE.lg,
    fontWeight: '700',
    color: COLORS.darkForest,
    marginBottom: SPACING.sm,
  },
  dayCard: {
    marginBottom: SPACING.sm,
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayDate: {
    fontSize: FONT_SIZE.md,
    fontWeight: '600',
    color: COLORS.gray800,
  },
  dayPoints: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.primaryGreen,
  },
  dayMinutes: {
    fontSize: FONT_SIZE.sm,
    color: COLORS.gray600,
    marginTop: 2,
  },
  dayApps: {
    flexDirection: 'row',
    marginTop: SPACING.xs,
    gap: SPACING.xs,
  },
  dayAppEmoji: {
    fontSize: 18,
  },
});
