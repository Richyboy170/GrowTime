import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  type ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { COLORS, SPACING, FONT_SIZE } from '../../src/constants/theme';
import { Button } from '../../src/components/common';
import { AppPicker } from '../../src/components/logging';
import { useForestStore } from '../../src/store/forestStore';
import { successHaptic } from '../../src/utils/haptics';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: '1',
    emoji: '🌱 🌳',
    title: 'Welcome to GrowTime',
    subtitle: 'Grow your focus, one tree at a time.',
  },
  {
    id: '2',
    emoji: '📱 → 🌲',
    title: 'How It Works',
    subtitle:
      'Track your app usage. Each app becomes a tree. Use apps mindfully and watch your forest thrive.',
  },
  {
    id: '3',
    emoji: '🌿',
    title: 'Choose Your First Apps',
    subtitle: 'Pick 1-3 apps to start tracking. You can add more later.',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const flatListRef = useRef<FlatList>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [pickerVisible, setPickerVisible] = useState(false);
  const [addedApps, setAddedApps] = useState<string[]>([]);
  const addTrackedApp = useForestStore((s) => s.addTrackedApp);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const handleNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    }
  };

  const handleAddApp = async (app: {
    name: string;
    emoji: string;
    color: string;
    species: string;
  }) => {
    try {
      await addTrackedApp({
        name: app.name,
        iconEmoji: app.emoji,
        iconColor: app.color,
        treeSpecies: app.species as any,
      });
      setAddedApps((prev) => [...prev, app.name]);
      successHaptic();
    } catch (error) {
      console.error('Failed to add app in onboarding:', error);
    }
  };

  const handleFinish = async () => {
    try {
      await AsyncStorage.setItem('onboarding_complete', 'true');
    } catch {}
    router.replace('/(tabs)/');
  };

  const renderSlide = ({ item, index }: { item: OnboardingSlide; index: number }) => (
    <View style={styles.slide}>
      <Animated.View entering={FadeInUp.duration(600)} style={styles.slideContent}>
        <Text style={styles.slideEmoji}>{item.emoji}</Text>
        <Text style={styles.slideTitle}>{item.title}</Text>
        <Text style={styles.slideSubtitle}>{item.subtitle}</Text>

        {index === 2 && (
          <View style={styles.appPickSection}>
            {addedApps.length > 0 && (
              <View style={styles.addedList}>
                {addedApps.map((name, i) => (
                  <Text key={i} style={styles.addedApp}>
                    ✅ {name}
                  </Text>
                ))}
              </View>
            )}
            <Button
              title="+ Choose an App"
              onPress={() => setPickerVisible(true)}
              variant="secondary"
              style={styles.pickButton}
            />
          </View>
        )}
      </Animated.View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />

      {/* Pagination dots */}
      <View style={styles.dotRow}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[styles.dot, currentIndex === i && styles.dotActive]}
          />
        ))}
      </View>

      {/* Bottom buttons */}
      <View style={styles.bottomButtons}>
        {currentIndex < 2 ? (
          <Button title="Next" onPress={handleNext} />
        ) : (
          <Button
            title={addedApps.length > 0 ? "Let's Grow!" : 'Skip for Now'}
            onPress={handleFinish}
          />
        )}
      </View>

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
    backgroundColor: COLORS.white,
  },
  slide: {
    width: SCREEN_WIDTH,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  slideContent: {
    alignItems: 'center',
    maxWidth: 340,
  },
  slideEmoji: {
    fontSize: 64,
    marginBottom: SPACING.xl,
  },
  slideTitle: {
    fontSize: FONT_SIZE.xxl,
    fontWeight: '700',
    color: COLORS.darkForest,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  slideSubtitle: {
    fontSize: FONT_SIZE.md,
    color: COLORS.gray600,
    textAlign: 'center',
    lineHeight: 24,
  },
  appPickSection: {
    marginTop: SPACING.xl,
    width: '100%',
    alignItems: 'center',
  },
  addedList: {
    marginBottom: SPACING.md,
    alignItems: 'center',
  },
  addedApp: {
    fontSize: FONT_SIZE.md,
    color: COLORS.primaryGreen,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  pickButton: {
    minWidth: 200,
  },
  dotRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.gray200,
  },
  dotActive: {
    backgroundColor: COLORS.primaryGreen,
    width: 24,
  },
  bottomButtons: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
  },
});
