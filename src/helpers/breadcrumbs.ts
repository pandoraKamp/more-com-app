import { getApp } from '@react-native-firebase/app';
import { getCrashlytics, log, setAttribute, setUserId } from '@react-native-firebase/crashlytics';
import * as Clarity from '@microsoft/react-native-clarity';

// Get crashlytics instance once using modular API
const app = getApp();
const crashlyticsInstance = getCrashlytics(app);

/**
 * Breadcrumb Logging Helper
 *
 * Provides comprehensive user journey tracking for both Crashlytics and Clarity.
 * Use this throughout your app to log user actions, navigation, and important events.
 *
 * When you see a crash in Crashlytics, the breadcrumbs will show you exactly
 * what the user did leading up to the crash.
 */

interface BreadcrumbOptions {
  category?: 'navigation' | 'user_action' | 'state_change' | 'api' | 'error' | 'lifecycle';
  metadata?: Record<string, any>;
  level?: 'info' | 'warning' | 'error';
}

let breadcrumbCounter = 0;
const MAX_BREADCRUMBS_IN_MEMORY = 100;
const breadcrumbHistory: string[] = [];

/**
 * Log a breadcrumb to both Crashlytics and Clarity
 *
 * @param message - Short description of what happened
 * @param options - Category, metadata, and level
 *
 * @example
 * logBreadcrumb('User tapped login button', { category: 'user_action' });
 * logBreadcrumb('API call failed', { category: 'api', level: 'error', metadata: { endpoint: '/users' } });
 */
export const logBreadcrumb = (message: string, options: BreadcrumbOptions = {}) => {
  const {
    category = 'user_action',
    metadata = {},
    level = 'info',
  } = options;

  breadcrumbCounter++;
  const timestamp = new Date().toISOString();
  const formattedMessage = `[${breadcrumbCounter}] [${category.toUpperCase()}] ${message}`;

  // Log to Crashlytics (visible in Custom Logs)
  const emoji = getEmojiForCategory(category, level);
  log(crashlyticsInstance, `${emoji} ${formattedMessage}`);

  // ONLY set critical attributes (not individual breadcrumb numbers)
  // This keeps the Keys tab clean
  setAttribute(crashlyticsInstance, 'last_action', message.substring(0, 100));
  setAttribute(crashlyticsInstance, 'last_action_time', timestamp);
  setAttribute(crashlyticsInstance, 'last_action_category', category);

  // Log metadata if provided (in Custom Logs only, not as attributes)
  if (Object.keys(metadata).length > 0) {
    const metadataStr = JSON.stringify(metadata);
    log(crashlyticsInstance, `   ↳ ${metadataStr}`);
  }

  // Log to Clarity as custom tag for session filtering
  Clarity.setCustomTag('last_action', message.substring(0, 100));
  Clarity.setCustomTag('last_action_category', category);

  // Keep in-memory history
  breadcrumbHistory.push(`${timestamp} - ${formattedMessage}`);
  if (breadcrumbHistory.length > MAX_BREADCRUMBS_IN_MEMORY) {
    breadcrumbHistory.shift();
  }

  // Console log in development
  if (__DEV__) {
    console.log(`🍞 ${formattedMessage}`, metadata);
  }
};

/**
 * Get emoji for category and level
 */
const getEmojiForCategory = (category: string, level: string): string => {
  if (level === 'error') return '❌';
  if (level === 'warning') return '⚠️';

  switch (category) {
    case 'navigation':
      return '🧭';
    case 'user_action':
      return '👆';
    case 'state_change':
      return '🔄';
    case 'api':
      return '📡';
    case 'error':
      return '❌';
    case 'lifecycle':
      return '♻️';
    default:
      return '📝';
  }
};

/**
 * Track screen view
 * Call this in each screen's useEffect or navigation listener
 */
export const logScreenView = (screenName: string, params?: Record<string, any>) => {
  // Log with params as metadata (in Custom Logs, not as attributes)
  logBreadcrumb(`Viewed screen: ${screenName}`, {
    category: 'navigation',
    metadata: params || {},
  });

  // Set ONLY current screen as attribute (keep Keys tab clean)
  setAttribute(crashlyticsInstance, 'current_screen', screenName);
  Clarity.setCustomTag('current_screen', screenName);
};

/**
 * Track user action (button tap, gesture, etc.)
 */
export const logUserAction = (action: string, details?: Record<string, any>) => {
  logBreadcrumb(action, {
    category: 'user_action',
    metadata: details,
  });
};

/**
 * Track API call
 */
export const logApiCall = (method: string, endpoint: string, status?: number, error?: string) => {
  const message = error
    ? `API ${method} ${endpoint} failed: ${error}`
    : `API ${method} ${endpoint} → ${status || 'pending'}`;

  logBreadcrumb(message, {
    category: 'api',
    level: error ? 'error' : 'info',
    metadata: { method, endpoint, status, error },
  });
};

/**
 * Track state change
 */
export const logStateChange = (stateName: string, from: any, to: any) => {
  logBreadcrumb(`State changed: ${stateName}`, {
    category: 'state_change',
    metadata: { state: stateName, from: String(from), to: String(to) },
  });
};

/**
 * Track app lifecycle event
 */
export const logLifecycleEvent = (event: 'foreground' | 'background' | 'active' | 'inactive') => {
  logBreadcrumb(`App ${event}`, {
    category: 'lifecycle',
  });
};

/**
 * Track error (non-fatal)
 */
export const logError = (error: Error | string, context?: string) => {
  const message = typeof error === 'string' ? error : error.message;
  logBreadcrumb(`Error: ${message}`, {
    category: 'error',
    level: 'error',
    metadata: { context, stack: typeof error === 'object' ? error.stack : undefined },
  });
};

/**
 * Track warning
 */
export const logWarning = (message: string, context?: string) => {
  logBreadcrumb(`Warning: ${message}`, {
    category: 'error',
    level: 'warning',
    metadata: { context },
  });
};

/**
 * Get breadcrumb history (for debugging)
 */
export const getBreadcrumbHistory = (): string[] => {
  return [...breadcrumbHistory];
};

/**
 * Print breadcrumb history to console
 */
export const printBreadcrumbHistory = () => {
  console.log('\n=== BREADCRUMB HISTORY ===');
  breadcrumbHistory.forEach((crumb) => console.log(crumb));
  console.log('==========================\n');
};

/**
 * Set user context (call after login)
 */
export const setUserContext = (userId: string, email?: string, attributes?: Record<string, string>) => {
  setUserId(crashlyticsInstance, userId);
  log(crashlyticsInstance, `👤 User context set: ${userId} (${email || 'no email'})`);

  if (email) {
    setAttribute(crashlyticsInstance, 'user_email', email);
  }

  if (attributes) {
    Object.entries(attributes).forEach(([key, value]) => {
      setAttribute(crashlyticsInstance, `user_${key}`, value);
    });
  }

  Clarity.setCustomUserId(userId);
  if (email) {
    Clarity.setCustomTag('user_email', email);
  }
};

/**
 * Clear user context (call after logout)
 */
export const clearUserContext = () => {
  setUserId(crashlyticsInstance, '');
  log(crashlyticsInstance, '👤 User logged out');

  Clarity.setCustomUserId('');

  logBreadcrumb('User logged out', { category: 'lifecycle' });
};

/**
 * Set custom attribute for filtering
 */
export const setCustomAttribute = (key: string, value: string) => {
  setAttribute(crashlyticsInstance, key, value);
  Clarity.setCustomTag(key, value);
};

/**
 * Track feature flag
 */
export const logFeatureFlag = (flagName: string, value: boolean | string) => {
  const valueStr = String(value);
  setAttribute(crashlyticsInstance, `feature_${flagName}`, valueStr);
  Clarity.setCustomTag(`feature_${flagName}`, valueStr);
  logBreadcrumb(`Feature flag: ${flagName} = ${valueStr}`, { category: 'state_change' });
};

/**
 * Track business event (purchase, signup, etc.)
 */
export const logBusinessEvent = (eventName: string, data?: Record<string, any>) => {
  logBreadcrumb(`Business event: ${eventName}`, {
    category: 'user_action',
    metadata: data,
  });

  // Set as attributes for filtering
  setAttribute(crashlyticsInstance, 'last_business_event', eventName);
  setAttribute(crashlyticsInstance, 'last_business_event_time', new Date().toISOString());

  Clarity.setCustomTag('last_business_event', eventName);
};
