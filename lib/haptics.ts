import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Triggers safe haptic feedback on supported mobile devices.
 * Gracefully ignores web and devices without haptic engines.
 */
export function triggerHaptic(
  type: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'selection' = 'light'
): void {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    if (type === 'selection') {
      void Haptics.selectionAsync();
    } else if (type === 'light') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } else if (type === 'medium') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    } else if (type === 'heavy') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else if (type === 'success') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else if (type === 'warning') {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    }
  } catch {
    // Ignore haptic errors on unsupported platforms
  }
}
