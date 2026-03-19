import { useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useDatabase } from '../src/hooks/useDatabase';
import { useForestStore } from '../src/store/forestStore';
import { useUserStore } from '../src/store/userStore';
import { requestNotificationPermissions, scheduleStreakRiskNotification } from '../src/utils/notifications';
import { registerBackgroundFetch } from '../src/utils/backgroundTasks';
import { COLORS } from '../src/constants/theme';

// Configure how notifications appear when the app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={COLORS.primaryGreen} />
    </View>
  );
}

export default function RootLayout() {
  const { isReady: dbReady } = useDatabase();
  const loadForest = useForestStore((s) => s.loadForest);
  const loadProfile = useUserStore((s) => s.loadProfile);
  const router = useRouter();
  const segments = useSegments();

  const [appReady, setAppReady] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  // Check onboarding status
  useEffect(() => {
    AsyncStorage.getItem('onboarding_complete')
      .then((value) => setOnboardingDone(value === 'true'))
      .catch(() => setOnboardingDone(true)); // default to done if error
  }, []);

  // Initialize app systems once the database is ready
  useEffect(() => {
    if (!dbReady) return;

    async function bootstrap() {
      try {
        // Load data from DB into stores
        await Promise.all([loadForest(), loadProfile()]);

        // Set up notifications
        const granted = await requestNotificationPermissions();
        if (granted) {
          await scheduleStreakRiskNotification();
        }

        // Register background refresh
        await registerBackgroundFetch();
      } catch (error) {
        console.error('[GrowTime] Bootstrap error:', error);
      }
      setAppReady(true);
    }

    bootstrap();
  }, [dbReady, loadForest, loadProfile]);

  // Navigate to onboarding on first launch
  useEffect(() => {
    if (!appReady || onboardingDone === null) return;

    if (!onboardingDone && segments[0] !== 'onboarding') {
      router.replace('/onboarding');
    }
  }, [appReady, onboardingDone]);

  // Listen for incoming notifications while the app is foregrounded
  useEffect(() => {
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      console.log('[GrowTime] Notification received:', notification.request.content.title);
    });

    const responseSubscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const title = response.notification.request.content.title ?? '';
      // Navigate to log screen when streak reminder is tapped
      if (title.includes('streak') || title.includes('tend your forest')) {
        router.push('/(tabs)/log');
      }
    });

    return () => {
      subscription.remove();
      responseSubscription.remove();
    };
  }, [router]);

  if (!dbReady || !appReady) {
    return <LoadingScreen />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="tree-detail" options={{ presentation: 'modal' }} />
        <Stack.Screen name="onboarding" />
      </Stack>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.offWhite,
  },
});
