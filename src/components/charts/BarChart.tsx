import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { COLORS, SPACING, FONT_SIZE } from '../../constants/theme';

interface BarData {
  label: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarData[];
  height?: number;
  barWidth?: number;
}

function AnimatedBar({
  item,
  maxValue,
  height,
  barWidth,
  index,
}: {
  item: BarData;
  maxValue: number;
  height: number;
  barWidth: number;
  index: number;
}) {
  const animHeight = useSharedValue(0);
  const targetHeight = maxValue > 0 ? (item.value / maxValue) * height : 0;

  useEffect(() => {
    animHeight.value = withDelay(
      index * 50,
      withTiming(targetHeight, { duration: 600 })
    );
  }, [targetHeight]);

  const barStyle = useAnimatedStyle(() => ({
    height: animHeight.value,
  }));

  return (
    <View style={[styles.barColumn, { width: barWidth }]}>
      <View style={[styles.barContainer, { height }]}>
        {item.value > 0 && (
          <Text style={styles.barValue}>{Math.round(item.value)}</Text>
        )}
        <Animated.View
          style={[
            styles.bar,
            {
              width: barWidth - 4,
              backgroundColor: item.color || COLORS.primaryGreen,
            },
            barStyle,
          ]}
        />
      </View>
      <Text style={styles.barLabel} numberOfLines={1}>
        {item.label}
      </Text>
    </View>
  );
}

export function BarChart({ data, height = 150, barWidth = 36 }: BarChartProps) {
  const maxValue = Math.max(...data.map((d) => d.value), 1);

  return (
    <View style={styles.container}>
      <View style={styles.chartRow}>
        {data.map((item, index) => (
          <AnimatedBar
            key={item.label + index}
            item={item}
            maxValue={maxValue}
            height={height}
            barWidth={barWidth}
            index={index}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: SPACING.sm,
  },
  chartRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  barColumn: {
    alignItems: 'center',
  },
  barContainer: {
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bar: {
    borderRadius: 4,
    minHeight: 2,
  },
  barValue: {
    fontSize: FONT_SIZE.xs,
    color: COLORS.gray600,
    marginBottom: 2,
  },
  barLabel: {
    fontSize: 10,
    color: COLORS.gray600,
    marginTop: 4,
    textAlign: 'center',
  },
});
