import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  withSpring,
  FadeIn,
  FadeOut,
  SlideInDown,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { COLORS, SPACING, FONT_SIZE } from '../../constants/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface GrowthAnimationProps {
  treeName: string;
  stageName: string;
  onDismiss: () => void;
}

// Particle burst component
function Particle({
  index,
  color,
  startX,
  startY,
}: {
  index: number;
  color: string;
  startX: number;
  startY: number;
}) {
  const angle = (index / 12) * Math.PI * 2;
  const distance = 60 + Math.random() * 40;
  const targetX = Math.cos(angle) * distance;
  const targetY = Math.sin(angle) * distance;

  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const opacity = useSharedValue(1);
  const scale = useSharedValue(0);

  useEffect(() => {
    const delay = index * 30;
    scale.value = withDelay(delay, withSpring(1, { damping: 8 }));
    translateX.value = withDelay(
      delay,
      withTiming(targetX, { duration: 800, easing: Easing.out(Easing.quad) })
    );
    translateY.value = withDelay(
      delay,
      withTiming(targetY, { duration: 800, easing: Easing.out(Easing.quad) })
    );
    opacity.value = withDelay(
      delay + 400,
      withTiming(0, { duration: 600 })
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: startX + translateX.value },
      { translateY: startY + translateY.value },
      { scale: scale.value },
    ],
    opacity: opacity.value,
  }));

  const isLeaf = index % 3 === 0;
  const size = isLeaf ? 10 : 6;

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          backgroundColor: color,
          borderRadius: isLeaf ? 5 : 3,
        },
        style,
      ]}
    />
  );
}

// Sparkle component
function Sparkle({ index }: { index: number }) {
  const angle = (index / 8) * Math.PI * 2;
  const distance = 80 + Math.random() * 30;
  const x = Math.cos(angle) * distance;
  const y = Math.sin(angle) * distance;

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0);

  useEffect(() => {
    const delay = 200 + index * 80;
    opacity.value = withDelay(
      delay,
      withSequence(
        withTiming(1, { duration: 200 }),
        withTiming(0, { duration: 600 })
      )
    );
    scale.value = withDelay(
      delay,
      withSequence(
        withSpring(1.2, { damping: 6 }),
        withTiming(0, { duration: 400 })
      )
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left: SCREEN_WIDTH / 2 + x - 4,
          top: 180 + y,
        },
        style,
      ]}
    >
      <Text style={{ fontSize: 14 }}>✨</Text>
    </Animated.View>
  );
}

export default function GrowthAnimation({
  treeName,
  stageName,
  onDismiss,
}: GrowthAnimationProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
      onDismiss();
    }, 3500);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  if (!visible) return null;

  const particleColors = [
    '#52B788', '#74C69D', '#D8F3DC', '#E9C46A', '#95D5B2',
    '#40916C', '#2D6A4F', '#B7E4C7', '#FFD166', '#06D6A0',
  ];

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(300)}
      style={styles.overlay}
      pointerEvents="none"
    >
      {/* Particle burst */}
      {Array.from({ length: 16 }).map((_, i) => (
        <Particle
          key={`p-${i}`}
          index={i}
          color={particleColors[i % particleColors.length]}
          startX={SCREEN_WIDTH / 2 - 5}
          startY={180}
        />
      ))}

      {/* Sparkles */}
      {Array.from({ length: 8 }).map((_, i) => (
        <Sparkle key={`s-${i}`} index={i} />
      ))}

      {/* Banner */}
      <Animated.View
        entering={SlideInDown.delay(300).springify().damping(12)}
        style={styles.banner}
      >
        <Text style={styles.bannerEmoji}>🌱</Text>
        <Text style={styles.bannerText}>
          {treeName} grew to {stageName}!
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    position: 'absolute',
    bottom: 160,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    gap: SPACING.sm,
  },
  bannerEmoji: {
    fontSize: 28,
  },
  bannerText: {
    fontSize: FONT_SIZE.md,
    fontWeight: '700',
    color: COLORS.darkForest,
    maxWidth: SCREEN_WIDTH * 0.6,
  },
});
