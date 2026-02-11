import crashlytics from '@react-native-firebase/crashlytics';
import * as Clarity from '@microsoft/react-native-clarity';
import DeviceInfo from 'react-native-device-info';

// Optional: Firebase Performance Monitoring (install with: yarn add @react-native-firebase/perf)
let perf: any = null;
try {
  perf = require('@react-native-firebase/perf').default;
} catch (e) {
  console.warn('Firebase Performance Monitoring not installed. Install with: yarn add @react-native-firebase/perf');
}

/**
 * Enhanced Crashlytics Helper
 * Provides comprehensive crash reporting with context and breadcrumbs
 */

// Track navigation breadcrumbs
let navigationHistory: string[] = [];
const MAX_BREADCRUMBS = 20;

export const logNavigationBreadcrumb = (screenName: string, params?: any) => {
  if (__DEV__) return;

  const breadcrumb = `Screen: ${screenName}${params ? ` | Params: ${JSON.stringify(params)}` : ''}`;
  navigationHistory.push(breadcrumb);

  // Keep only last N breadcrumbs
  if (navigationHistory.length > MAX_BREADCRUMBS) {
    navigationHistory = navigationHistory.slice(-MAX_BREADCRUMBS);
  }

  crashlytics().log(breadcrumb);

  // Also log to Clarity for session replay context
  Clarity.setCustomTag('last_screen', screenName);
};

/**
 * Log ANR-like scenarios before they become ANRs
 */
export const logPerformanceWarning = (
  operation: string,
  duration: number,
  threshold: number = 1000
) => {
  if (__DEV__) return;

  if (duration > threshold) {
    crashlytics().log(
      `⚠️ SLOW OPERATION: ${operation} took ${duration}ms (threshold: ${threshold}ms)`
    );
    crashlytics().setAttribute('last_slow_operation', operation);
    crashlytics().setAttribute('last_slow_duration', duration.toString());

    // Non-fatal error for tracking
    crashlytics().recordError(
      new Error(`Slow operation: ${operation} (${duration}ms)`),
      'performance_warning'
    );
  }
};

/**
 * Enhanced error logging with full context and session correlation
 */
export const logErrorWithContext = (
  error: Error,
  context: string,
  additionalInfo?: Record<string, any>
) => {
  if (__DEV__) {
    console.error(`[${context}]`, error, additionalInfo);
    return;
  }

  // Import session correlation and review correlation
  const { logCorrelatedError } = require('./sessionCorrelation');

  // Log with correlation (links to Clarity)
  const crashId = logCorrelatedError(error, context, 'error');

  // Add context breadcrumb
  crashlytics().log(`Error in ${context}: ${error.message} (ID: ${crashId})`);

  // Set custom attributes
  crashlytics().setAttribute('error_context', context);
  crashlytics().setAttribute('error_screen', navigationHistory[navigationHistory.length - 1] || 'unknown');

  if (additionalInfo) {
    Object.entries(additionalInfo).forEach(([key, value]) => {
      crashlytics().setAttribute(
        `error_${key}`,
        typeof value === 'string' ? value : JSON.stringify(value)
      );
    });
  }

  // Add navigation history
  crashlytics().setAttribute('navigation_history', navigationHistory.join(' → '));

  // Record non-fatal error
  crashlytics().recordError(error, context);
};

/**
 * Track user actions that might lead to ANRs
 */
export const logUserAction = (action: string, metadata?: Record<string, any>) => {
  if (__DEV__) return;

  const log = `Action: ${action}${metadata ? ` | ${JSON.stringify(metadata)}` : ''}`;
  crashlytics().log(log);

  // Track in Clarity for session replay
  Clarity.setCustomTag('last_action', action);
};

/**
 * Set device-specific attributes for better issue segmentation
 */
export const setDeviceAttributes = async () => {
  if (__DEV__) return;

  try {
    const [
      brand,
      deviceId,
      model,
      systemVersion,
      totalMemory,
      maxMemory,
      isTablet,
      carrier,
      batteryLevel,
    ] = await Promise.all([
      DeviceInfo.getBrand(),
      DeviceInfo.getDeviceId(),
      DeviceInfo.getModel(),
      DeviceInfo.getSystemVersion(),
      DeviceInfo.getTotalMemory(),
      DeviceInfo.getMaxMemory(),
      DeviceInfo.isTablet(),
      DeviceInfo.getCarrier(),
      DeviceInfo.getBatteryLevel(),
    ]);

    // Crashlytics attributes
    crashlytics().setAttribute('device_brand', brand);
    crashlytics().setAttribute('device_model', model);
    crashlytics().setAttribute('device_id', deviceId);
    crashlytics().setAttribute('os_version', systemVersion);
    crashlytics().setAttribute('total_memory_mb', Math.round(totalMemory / 1024 / 1024).toString());
    crashlytics().setAttribute('max_memory_mb', Math.round(maxMemory / 1024 / 1024).toString());
    crashlytics().setAttribute('is_tablet', isTablet.toString());
    crashlytics().setAttribute('carrier', carrier || 'unknown');
    crashlytics().setAttribute('battery_level', Math.round(batteryLevel * 100).toString());

    // Clarity session properties
    Clarity.setCustomUserId(`${brand}_${model}_${deviceId}`);
    Clarity.setCustomTag('device_brand', brand);
    Clarity.setCustomTag('device_model', model);
    Clarity.setCustomTag('os_version', systemVersion);
    Clarity.setCustomTag('is_tablet', isTablet.toString());

  } catch (error) {
    console.error('Failed to set device attributes:', error);
  }
};

/**
 * Firebase Performance Monitoring Helpers
 */

// Track API call performance
export const trackApiCall = async (
  endpoint: string,
  method: string,
  callback: () => Promise<any>
) => {
  if (__DEV__ || !perf) return callback();

  const trace = await perf().startTrace(`api_${method}_${endpoint.replace(/\//g, '_')}`);
  trace.putAttribute('endpoint', endpoint);
  trace.putAttribute('method', method);

  const startTime = Date.now();

  try {
    const result = await callback();
    const duration = Date.now() - startTime;

    trace.putMetric('duration_ms', duration);
    trace.putAttribute('status', 'success');

    // Log slow API calls
    if (duration > 3000) {
      logPerformanceWarning(`API ${method} ${endpoint}`, duration, 3000);
    }

    await trace.stop();
    return result;
  } catch (error) {
    const duration = Date.now() - startTime;
    trace.putMetric('duration_ms', duration);
    trace.putAttribute('status', 'error');
    await trace.stop();

    logErrorWithContext(error as Error, `API ${method} ${endpoint}`, {
      duration,
      endpoint,
      method,
    });

    throw error;
  }
};

// Track screen render performance
export const trackScreenRender = async (screenName: string) => {
  if (__DEV__ || !perf) return null;

  const trace = await perf().startTrace(`screen_${screenName}`);
  trace.putAttribute('screen', screenName);

  return {
    stop: async (success: boolean = true) => {
      trace.putAttribute('status', success ? 'success' : 'error');
      await trace.stop();
    },
  };
};

/**
 * Clarity Custom Events
 * Track key user journeys for session replay analysis
 */

export const trackClarityEvent = (eventName: string, metadata?: Record<string, string>) => {
  if (__DEV__) return;

  try {
    Clarity.setCustomTag(eventName, 'triggered');

    if (metadata) {
      Object.entries(metadata).forEach(([key, value]) => {
        Clarity.setCustomTag(`${eventName}_${key}`, value);
      });
    }
  } catch (error) {
    console.warn('Failed to track Clarity event:', error);
  }
};

// Specific tracking for common user flows
export const trackUserFlow = {
  startedDateSelection: () => {
    trackClarityEvent('date_picker_opened');
    logUserAction('opened_date_picker');
  },

  completedDateSelection: (date: Date) => {
    trackClarityEvent('date_picker_completed', {
      selected_date: date.toISOString().split('T')[0]
    });
    logUserAction('completed_date_selection', { date: date.toISOString() });
  },

  encounteredException: (screen: string, action: string) => {
    trackClarityEvent('exception_encountered', { screen, action });
    crashlytics().log(`User encountered exception on ${screen} during ${action}`);
  },

  navigationBlocked: (from: string, to: string, reason: string) => {
    trackClarityEvent('navigation_blocked', { from, to, reason });
    crashlytics().log(`Navigation blocked: ${from} → ${to} (${reason})`);
  },

  performanceIssue: (screen: string, issue: string) => {
    trackClarityEvent('performance_issue', { screen, issue });
    crashlytics().log(`Performance issue on ${screen}: ${issue}`);
  },
};

/**
 * Session quality tracking
 */
export const trackSessionQuality = async () => {
  if (__DEV__) return;

  try {
    const [freeMemory, usedMemory, batteryLevel] = await Promise.all([
      DeviceInfo.getFreeDiskStorage(),
      DeviceInfo.getUsedMemory(),
      DeviceInfo.getBatteryLevel(),
    ]);

    const metrics = {
      free_storage_mb: Math.round(freeMemory / 1024 / 1024),
      used_memory_mb: Math.round(usedMemory / 1024 / 1024),
      battery_level: Math.round(batteryLevel * 100),
    };

    // Log to Crashlytics
    Object.entries(metrics).forEach(([key, value]) => {
      crashlytics().setAttribute(key, value.toString());
    });

    // Tag in Clarity
    Object.entries(metrics).forEach(([key, value]) => {
      Clarity.setCustomTag(key, value.toString());
    });

    // Warn about low resources
    if (metrics.used_memory_mb > 500) {
      crashlytics().log(`⚠️ High memory usage: ${metrics.used_memory_mb}MB`);
    }

    if (metrics.battery_level < 15) {
      crashlytics().log(`⚠️ Low battery: ${metrics.battery_level}%`);
    }

  } catch (error) {
    console.warn('Failed to track session quality:', error);
  }
};

/**
 * ANR Detection Simulation
 * Log when main thread is potentially blocked
 */
let lastHeartbeat = Date.now();

export const startANRDetection = () => {
  if (__DEV__) return;

  // Reset heartbeat every 100ms
  const heartbeatInterval = setInterval(() => {
    lastHeartbeat = Date.now();
  }, 100);

  // Check for blocked main thread every 500ms
  const checkInterval = setInterval(() => {
    const timeSinceLastBeat = Date.now() - lastHeartbeat;

    if (timeSinceLastBeat > 500) {
      const screen = navigationHistory.length > 0 ? navigationHistory[navigationHistory.length - 1] : 'unknown';
      crashlytics().log(`⚠️ Potential ANR detected: ${timeSinceLastBeat}ms since last heartbeat`);
      crashlytics().setAttribute('potential_anr_duration', timeSinceLastBeat.toString());

      // Log what screen this happened on
      if (navigationHistory.length > 0) {
        crashlytics().log(`ANR on: ${screen}`);
      }
    }
  }, 500);

  // Cleanup function
  return () => {
    clearInterval(heartbeatInterval);
    clearInterval(checkInterval);
  };
};
