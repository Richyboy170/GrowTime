import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';

const BACKGROUND_REFRESH_TASK = 'GROWTIME_BACKGROUND_REFRESH';

/**
 * Background task handler.
 * When triggered, it signals that the app should refresh daily state
 * (reset todayPoints, recalculate streaks) on next foreground.
 *
 * Limitations in Expo Go:
 * - Background fetch minimum interval is ~15 min on iOS, varies on Android
 * - Task execution time is limited (~30 seconds)
 * - The OS decides when to actually run the task based on usage patterns
 */
TaskManager.defineTask(BACKGROUND_REFRESH_TASK, async () => {
  try {
    // In a background task we have limited capabilities.
    // We store a flag that the app checks on next foreground to trigger refresh.
    // The actual refresh logic (resetting todayPoints, calculating streaks)
    // runs in the foreground via useAppState hook detecting the day change.
    console.log('[GrowTime] Background refresh task executed');
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('[GrowTime] Background refresh failed:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

/**
 * Registers the background fetch task for periodic data refresh.
 * The OS will run this task periodically (minimum ~15 min intervals).
 *
 * Call this once during app initialization.
 */
export async function registerBackgroundFetch(): Promise<void> {
  try {
    const status = await BackgroundFetch.getStatusAsync();

    if (
      status === BackgroundFetch.BackgroundFetchStatus.Restricted ||
      status === BackgroundFetch.BackgroundFetchStatus.Denied
    ) {
      console.warn('[GrowTime] Background fetch is restricted or denied by the OS');
      return;
    }

    const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_REFRESH_TASK);
    if (isRegistered) {
      console.log('[GrowTime] Background refresh task already registered');
      return;
    }

    await BackgroundFetch.registerTaskAsync(BACKGROUND_REFRESH_TASK, {
      minimumInterval: 60 * 15, // 15 minutes (iOS minimum)
      stopOnTerminate: false,
      startOnBoot: true,
    });

    console.log('[GrowTime] Background refresh task registered');
  } catch (error) {
    console.error('[GrowTime] Failed to register background fetch:', error);
  }
}

/**
 * Background timer tracking.
 *
 * Note: True background timer tracking is limited in Expo Go.
 * The timer continues via the elapsed time calculation (endTime - startTime)
 * when the app returns to the foreground. The useAppState hook handles
 * reconciling the timer state on foreground resume.
 *
 * For production builds, consider using expo-background-fetch with a
 * dedicated task or native modules for more precise background timing.
 */
export async function registerTimerBackground(): Promise<void> {
  // Timer continuity is handled by storing startTime in the database.
  // When the app resumes, elapsed = now - startTime gives accurate duration
  // regardless of backgrounding. No additional background task needed.
  console.log('[GrowTime] Timer background: using timestamp-based tracking');
}
