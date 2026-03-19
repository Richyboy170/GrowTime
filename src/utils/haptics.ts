import * as Haptics from 'expo-haptics';

/** Light tap feedback — for subtle interactions like toggling or selecting */
export function lightTap(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/** Medium tap feedback — for button presses and confirmations */
export function mediumTap(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
}

/** Success haptic — for completed actions like saving a log */
export function successHaptic(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}

/** Error haptic — for failed actions or invalid input */
export function errorHaptic(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
}
