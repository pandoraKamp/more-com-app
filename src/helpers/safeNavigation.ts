import { NavigationProp } from '@react-navigation/native';
import { logWarning } from './breadcrumbs';

/**
 * Safe Navigation Helpers
 *
 * Prevents ScreenStack NullPointerException crashes by adding defensive checks
 * before navigation operations. These crashes occur when React Native tries to
 * navigate while the screen component is null or being unmounted.
 *
 * Common scenarios:
 * - Rapid tab switching
 * - Navigation during screen transition
 * - Navigation while screen is mounting/unmounting
 */

/**
 * Safely navigate to a screen with null checks and error handling
 *
 * @param navigation - React Navigation navigation prop
 * @param screenName - Name of the screen to navigate to
 * @param params - Optional navigation params
 * @param options - Optional configuration
 * @param options.skipFocusCheck - Skip the isFocused check (useful for tab navigation)
 * @returns true if navigation succeeded, false otherwise
 */
export const safeNavigate = (
  navigation: NavigationProp<any>,
  screenName: string,
  params?: any,
  options?: { skipFocusCheck?: boolean }
): boolean => {
  try {
    // Check if navigation object exists
    if (!navigation) {
      logWarning('Navigation object is null', 'safeNavigation');
      return false;
    }

    // Check if navigation is ready (not during transition)
    // Skip this check for tab navigation since tabs can be navigated to when not focused
    if (!options?.skipFocusCheck && typeof navigation.isFocused === 'function' && !navigation.isFocused()) {
      logWarning('Navigation attempted while screen not focused', 'safeNavigation');
      return false;
    }

    // Check if navigate function exists
    if (typeof navigation.navigate !== 'function') {
      logWarning('Navigate function not available', 'safeNavigation');
      return false;
    }

    // Perform navigation
    navigation.navigate(screenName as never, params as never);
    return true;
  } catch (error) {
    logWarning(
      `Navigation failed to ${screenName}: ${error}`,
      'safeNavigation'
    );
    return false;
  }
};

/**
 * Safely go back with null checks
 *
 * @param navigation - React Navigation navigation prop
 * @returns true if navigation succeeded, false otherwise
 */
export const safeGoBack = (navigation: NavigationProp<any>): boolean => {
  try {
    if (!navigation || typeof navigation.goBack !== 'function') {
      logWarning('GoBack not available', 'safeNavigation');
      return false;
    }

    if (typeof navigation.canGoBack === 'function' && !navigation.canGoBack()) {
      logWarning('Cannot go back - at root screen', 'safeNavigation');
      return false;
    }

    navigation.goBack();
    return true;
  } catch (error) {
    logWarning(`GoBack failed: ${error}`, 'safeNavigation');
    return false;
  }
};

/**
 * Safely reset navigation stack
 *
 * @param navigation - React Navigation navigation prop
 * @param routeName - Route to reset to
 * @param params - Optional params
 * @returns true if reset succeeded, false otherwise
 */
export const safeReset = (
  navigation: NavigationProp<any>,
  routeName: string,
  params?: any
): boolean => {
  try {
    if (!navigation || typeof navigation.reset !== 'function') {
      logWarning('Reset not available', 'safeNavigation');
      return false;
    }

    navigation.reset({
      index: 0,
      routes: [{ name: routeName as never, params }],
    });
    return true;
  } catch (error) {
    logWarning(`Reset failed: ${error}`, 'safeNavigation');
    return false;
  }
};

/**
 * Debounced navigation to prevent rapid successive navigation calls
 * that can trigger ScreenStack crashes
 */
let lastNavigationTime = 0;
const NAVIGATION_DEBOUNCE_MS = 300;

export const debouncedNavigate = (
  navigation: NavigationProp<any>,
  screenName: string,
  params?: any,
  options?: { skipFocusCheck?: boolean }
): boolean => {
  const now = Date.now();

  if (now - lastNavigationTime < NAVIGATION_DEBOUNCE_MS) {
    logWarning(
      `Navigation debounced (too fast): ${screenName}`,
      'safeNavigation'
    );
    return false;
  }

  lastNavigationTime = now;
  return safeNavigate(navigation, screenName, params, options);
};
