import { createNavigationContainerRef } from '@react-navigation/native';
import { logScreenView } from './breadcrumbs';
import { logAnalyticsScreenView } from './analyticsHelper';
import { SEARCH_ROUTES } from '../constants/routes';

/**
 * Navigation Tracking Helper
 *
 * Automatically tracks screen navigation for breadcrumb logging.
 * Integrates with React Navigation to log every screen view.
 */

// Create a ref to access navigation from anywhere
export const navigationRef = createNavigationContainerRef();

// ExploreScreen: logged by useExploreScreenView with the header title (screen_title)
const SCREENS_WITH_OWN_SCREEN_VIEW: string[] = [SEARCH_ROUTES.EXPLORE_SCREEN];

let previousRouteName: string | undefined;
let screenViewCounter = 0;

/**
 * Track navigation state change
 * Call this from NavigationContainer's onStateChange prop
 */
export const trackNavigationStateChange = () => {
  if (!navigationRef.isReady()) {
    return;
  }

  const currentRoute = navigationRef.getCurrentRoute();
  const currentRouteName = currentRoute?.name;
  const params = currentRoute?.params;

  // Only log if route changed
  if (currentRouteName && currentRouteName !== previousRouteName) {
    screenViewCounter++;

    // Format screen name with params for readability
    const paramsStr = params ? ` (${JSON.stringify(params).substring(0, 100)})` : '';

    // Log screen view (metadata stays in Custom Logs, not Keys)
    logScreenView(`${currentRouteName}${paramsStr}`, params);

    // GA4 screen_view (route name only, no params) — used as the impression base for
    // Home banners and Search tiles/hashtag chips.
    // Screens in SCREENS_WITH_OWN_SCREEN_VIEW log their own screen_view with extra params.
    if (!SCREENS_WITH_OWN_SCREEN_VIEW.includes(currentRouteName)) {
      logAnalyticsScreenView(currentRouteName);
    }

    previousRouteName = currentRouteName;
  }
};

/**
 * Get current screen name (useful for error context)
 */
export const getCurrentScreenName = (): string | undefined => {
  if (!navigationRef.isReady()) {
    return undefined;
  }

  return navigationRef.getCurrentRoute()?.name;
};

/**
 * Get navigation history (last 10 screens)
 */
const navigationHistory: string[] = [];
const MAX_HISTORY = 10;

export const addToNavigationHistory = (screenName: string) => {
  navigationHistory.push(screenName);
  if (navigationHistory.length > MAX_HISTORY) {
    navigationHistory.shift();
  }
};

export const getNavigationHistory = (): string[] => {
  return [...navigationHistory];
};
