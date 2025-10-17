import { Platform } from 'react-native';

/**
 * Returns the bottom tab bar height based on the platform.
 * @returns {number} 76 for Android, 88 for iOS
 */
export const useBottomTabBarHeight = (): number => {
  return Platform.OS === 'android' ? 76 : 88;
};
