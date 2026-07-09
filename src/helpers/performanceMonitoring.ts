import { getCrashlytics, log, setAttribute, recordError } from '@react-native-firebase/crashlytics';
import * as Clarity from '@microsoft/react-native-clarity';
import DeviceInfo from 'react-native-device-info';

// Get crashlytics instance once using modular API
const crashlyticsInstance = getCrashlytics();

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

  log(crashlyticsInstance, breadcrumb);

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
    log(crashlyticsInstance,
      `⚠️ SLOW OPERATION: ${operation} took ${duration}ms (threshold: ${threshold}ms)`
    );
    setAttribute(crashlyticsInstance, 'last_slow_operation', operation);
    setAttribute(crashlyticsInstance, 'last_slow_duration', duration.toString());

    // Non-fatal error for tracking
    recordError(crashlyticsInstance,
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
  log(crashlyticsInstance, `Error in ${context}: ${error.message} (ID: ${crashId})`);

  // Set custom attributes
  setAttribute(crashlyticsInstance, 'error_context', context);
  setAttribute(crashlyticsInstance, 'error_screen', navigationHistory[navigationHistory.length - 1] || 'unknown');

  if (additionalInfo) {
    Object.entries(additionalInfo).forEach(([key, value]) => {
      setAttribute(crashlyticsInstance,
        `error_${key}`,
        typeof value === 'string' ? value : JSON.stringify(value)
      );
    });
  }

  // Add navigation history
  setAttribute(crashlyticsInstance, 'navigation_history', navigationHistory.join(' → '));

  // Record non-fatal error
  recordError(crashlyticsInstance, error, context);
};

/**
 * Track user actions that might lead to ANRs
 */
export const logUserAction = (action: string, metadata?: Record<string, any>) => {
  if (__DEV__) return;

  const logMessage = `Action: ${action}${metadata ? ` | ${JSON.stringify(metadata)}` : ''}`;
  log(crashlyticsInstance, logMessage);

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
    setAttribute(crashlyticsInstance, 'device_brand', brand);
    setAttribute(crashlyticsInstance, 'device_model', model);
    setAttribute(crashlyticsInstance, 'device_id', deviceId);
    setAttribute(crashlyticsInstance, 'os_version', systemVersion);
    setAttribute(crashlyticsInstance, 'total_memory_mb', Math.round(totalMemory / 1024 / 1024).toString());
    setAttribute(crashlyticsInstance, 'max_memory_mb', Math.round(maxMemory / 1024 / 1024).toString());
    setAttribute(crashlyticsInstance, 'is_tablet', isTablet.toString());
    setAttribute(crashlyticsInstance, 'carrier', carrier || 'unknown');
    setAttribute(crashlyticsInstance, 'battery_level', Math.round(batteryLevel * 100).toString());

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
    log(crashlyticsInstance, `User encountered exception on ${screen} during ${action}`);
  },

  navigationBlocked: (from: string, to: string, reason: string) => {
    trackClarityEvent('navigation_blocked', { from, to, reason });
    log(crashlyticsInstance, `Navigation blocked: ${from} → ${to} (${reason})`);
  },

  performanceIssue: (screen: string, issue: string) => {
    trackClarityEvent('performance_issue', { screen, issue });
    log(crashlyticsInstance, `Performance issue on ${screen}: ${issue}`);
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
      setAttribute(crashlyticsInstance, key, value.toString());
    });

    // Tag in Clarity
    Object.entries(metrics).forEach(([key, value]) => {
      Clarity.setCustomTag(key, value.toString());
    });

    // Warn about low resources
    if (metrics.used_memory_mb > 500) {
      log(crashlyticsInstance, `⚠️ High memory usage: ${metrics.used_memory_mb}MB`);
    }

    if (metrics.battery_level < 15) {
      log(crashlyticsInstance, `⚠️ Low battery: ${metrics.battery_level}%`);
    }

  } catch (error) {
    console.warn('Failed to track session quality:', error);
  }
};

/**
 * Clarity memory pressure guard.
 *
 * Pauses Clarity recording when Java heap usage exceeds PAUSE_THRESHOLD_MB and
 * resumes it once it drops back below RESUME_THRESHOLD_MB. This prevents the
 * Clarity SDK's background threads from triggering OOM when the app heap is
 * nearly exhausted (observed in crash logs: failed to allocate 24–32 bytes in
 * com.microsoft.clarity after heavy MapScreen↔FiltersScreen navigation).
 *
 * Thresholds are conservative — all known devices have a 256MB max heap.
 * At 180MB used the heap has ~76MB left, which is enough to warn; at 200MB
 * (78% of 256MB) the risk of fragmentation-induced OOM is significant.
 */
const CLARITY_PAUSE_THRESHOLD_MB = 180;
const CLARITY_RESUME_THRESHOLD_MB = 140;
const CLARITY_MEMORY_CHECK_INTERVAL_MS = 5000;
let clarityMemoryGuardInterval: ReturnType<typeof setInterval> | null = null;
let clarityPausedByGuard = false;

export const startClarityMemoryGuard = () => {
  if (__DEV__) return;
  if (clarityMemoryGuardInterval) return; // already running

  clarityMemoryGuardInterval = setInterval(async () => {
    try {
      const usedMemory = await DeviceInfo.getUsedMemory();
      const usedMB = Math.round(usedMemory / 1024 / 1024);

      if (!clarityPausedByGuard && usedMB >= CLARITY_PAUSE_THRESHOLD_MB) {
        const paused = await Clarity.pause();
        if (paused) {
          clarityPausedByGuard = true;
          setAttribute(crashlyticsInstance, 'clarity_paused_at_mb', usedMB.toString());
          log(crashlyticsInstance, `⚠️ Clarity paused: used_memory=${usedMB}MB >= ${CLARITY_PAUSE_THRESHOLD_MB}MB threshold`);
        }
      } else if (clarityPausedByGuard && usedMB <= CLARITY_RESUME_THRESHOLD_MB) {
        const resumed = await Clarity.resume();
        if (resumed) {
          clarityPausedByGuard = false;
          setAttribute(crashlyticsInstance, 'clarity_resumed_at_mb', usedMB.toString());
          log(crashlyticsInstance, `✅ Clarity resumed: used_memory=${usedMB}MB <= ${CLARITY_RESUME_THRESHOLD_MB}MB threshold`);
        }
      }
    } catch (error) {
      // Never throw from a guard — silently continue
    }
  }, CLARITY_MEMORY_CHECK_INTERVAL_MS);
};

export const stopClarityMemoryGuard = () => {
  if (clarityMemoryGuardInterval) {
    clearInterval(clarityMemoryGuardInterval);
    clarityMemoryGuardInterval = null;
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
      log(crashlyticsInstance, `⚠️ Potential ANR detected: ${timeSinceLastBeat}ms since last heartbeat`);
      setAttribute(crashlyticsInstance, 'potential_anr_duration', timeSinceLastBeat.toString());

      // Log what screen this happened on
      if (navigationHistory.length > 0) {
        log(crashlyticsInstance, `ANR on: ${screen}`);
      }
    }
  }, 500);

  // Cleanup function
  return () => {
    clearInterval(heartbeatInterval);
    clearInterval(checkInterval);
  };
};
