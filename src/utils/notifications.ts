import * as Notifications from 'expo-notifications';

// Configure how notifications are handled when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Requests notification permissions from the user.
 * @returns Whether permission was granted
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') return true;

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Failed to request notification permissions:', error);
    return false;
  }
}

/**
 * Schedules a daily repeating reminder to log app usage.
 * @param hour - Hour of day (0-23)
 * @param minute - Minute of hour (0-59)
 * @returns The notification identifier for cancellation
 */
export async function scheduleDailyReminder(
  hour: number,
  minute: number
): Promise<string> {
  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: '🌳 Time to tend your forest!',
        body: "Log today's app usage and watch your trees grow.",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
      },
    });
    return id;
  } catch (error) {
    console.error('Failed to schedule daily reminder:', error);
    throw error;
  }
}

/**
 * Schedules a one-time milestone notification after a delay.
 * Used when a tree levels up.
 * @param treeName - Display name of the tree/app
 * @param stageName - Name of the new growth stage
 * @param delay - Seconds to wait before firing
 */
export async function scheduleMilestoneNotification(
  treeName: string,
  stageName: string,
  delay: number
): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `🎉 ${treeName} leveled up!`,
        body: `Your ${treeName} tree grew to ${stageName}! Keep it going.`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(delay, 1),
        repeats: false,
      },
    });
  } catch (error) {
    console.error('Failed to schedule milestone notification:', error);
  }
}

/**
 * Schedules a daily streak-risk reminder at 8 PM.
 * Fires every day — the app logic should check whether the user has already logged.
 *
 * Note: In Expo Go, daily triggers work but may have slight timing variations.
 */
export async function scheduleStreakRiskNotification(): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "⏰ Don't break your streak!",
        body: "You haven't logged today. Quick — log your usage to keep your streak alive!",
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: 20,
        minute: 0,
      },
    });
  } catch (error) {
    console.error('Failed to schedule streak risk notification:', error);
  }
}

/** Cancels all scheduled notifications */
export async function cancelAllNotifications(): Promise<void> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.error('Failed to cancel all notifications:', error);
  }
}

/** Cancels a specific scheduled notification by ID */
export async function cancelNotification(id: string): Promise<void> {
  try {
    await Notifications.cancelScheduledNotificationAsync(id);
  } catch (error) {
    console.error('Failed to cancel notification:', error);
  }
}
