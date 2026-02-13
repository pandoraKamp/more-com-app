import { getCrashlytics, log, setAttribute, setUserId, recordError } from '@react-native-firebase/crashlytics';
import * as Clarity from '@microsoft/react-native-clarity';
import { MMKV } from 'react-native-mmkv';
import uuid from 'react-native-uuid';

// Get crashlytics instance once using modular API
const crashlyticsInstance = getCrashlytics();

/**
 * Session Correlation Helper
 * Links Crashlytics crashes/ANRs with Clarity session recordings
 *
 * Usage:
 * 1. Initialize on app start: initializeSessionCorrelation()
 * 2. When you see a crash in Crashlytics, copy the session_id attribute
 * 3. Search for that session_id in Clarity to watch the recording
 * 4. Vice versa: copy Clarity session URL and search in Crashlytics
 */

const storage = new MMKV({
  id: 'session-correlation',
});

interface SessionMetadata {
  sessionId: string;
  claritySessionId: string | null;
  crashlyticsUserId: string | null;
  startTime: string;
  lastActivity: string;
  crashCount: number;
  errorCount: number;
}

let currentSession: SessionMetadata | null = null;

/**
 * Generate a unique session ID that's used across both platforms
 */
export const generateSessionId = (): string => {
  // Format: session_YYYYMMDD_HHMMSS_UUID
  const now = new Date();
  const timestamp = now
    .toISOString()
    .replace(/[-:]/g, '')
    .replace('T', '_')
    .split('.')[0];
  const shortUuid = uuid.v4().toString().split('-')[0];
  return `session_${timestamp}_${shortUuid}`;
};

// Allow forcing correlation in development mode for testing
// Set this to true in your test screen to test correlation in dev mode
let FORCE_ENABLE_IN_DEV = false;

export const setForceEnableInDev = (enabled: boolean) => {
  FORCE_ENABLE_IN_DEV = enabled;
};

/**
 * Initialize a new session with correlation IDs
 * Returns both sessionId and deviceId for use in Clarity initialization
 */
export const initializeSessionCorrelation = async (): Promise<{ sessionId: string; deviceId: string } | null> => {
  if (__DEV__ && !FORCE_ENABLE_IN_DEV) {
    console.log('🔗 Session correlation disabled in development mode');
    console.log('💡 To test in dev mode, call setForceEnableInDev(true) first');
    return null;
  }

  try {
    // Import DeviceInfo dynamically to avoid issues
    const DeviceInfo = require('react-native-device-info');

    // Generate new session ID
    const sessionId = generateSessionId();

    // Get device unique ID to use as consistent user ID across platforms
    let deviceId: string | null = null;
    try {
      deviceId = await DeviceInfo.getUniqueId();
      console.log(`📱 Device ID retrieved: ${deviceId}`);
      log(crashlyticsInstance, `Device ID: ${deviceId || 'NULL'}`); // Log to Crashlytics dashboard
    } catch (error) {
      const errorMsg = `Failed to get device ID: ${error}`;
      console.warn(errorMsg);
      log(crashlyticsInstance, errorMsg);
    }

    // Fallback: If getUniqueId() fails, try other methods
    if (!deviceId) {
      const warnMsg = 'getUniqueId() returned null, trying fallbacks';
      console.warn(`⚠️ ${warnMsg}`);
      log(crashlyticsInstance, `⚠️ ${warnMsg}`);

      try {
        // Try different methods
        deviceId = await DeviceInfo.getAndroidId?.() ||
                   await DeviceInfo.getUniqueIdSync?.() ||
                   DeviceInfo.getDeviceId?.() ||
                   sessionId; // Ultimate fallback: use session ID

        const fallbackMsg = `Fallback device ID: ${deviceId}`;
        console.log(`📱 ${fallbackMsg}`);
        log(crashlyticsInstance, fallbackMsg);
      } catch (e) {
        const failMsg = `All device ID methods failed: ${e}`;
        console.error(failMsg);
        log(crashlyticsInstance, `❌ ${failMsg}`);
        deviceId = sessionId; // Use session ID as last resort
      }
    }

    // Initialize session metadata
    currentSession = {
      sessionId,
      claritySessionId: null, // Will be set by Clarity callback
      crashlyticsUserId: deviceId || sessionId, // Use session ID as fallback
      startTime: new Date().toISOString(),
      lastActivity: new Date().toISOString(),
      crashCount: 0,
      errorCount: 0,
    };

    // Store in MMKV for persistence
    storage.set('current_session', JSON.stringify(currentSession));

    // Set in Crashlytics (primary correlation ID)
    setAttribute(crashlyticsInstance, 'session_id', sessionId);
    setAttribute(crashlyticsInstance, 'session_start_time', currentSession.startTime);

    if (deviceId) {
      setUserId(crashlyticsInstance, deviceId); // Set consistent user ID
      log(crashlyticsInstance, `✅ Crashlytics User ID set: ${deviceId}`);
      console.log(`👤 Crashlytics User ID set: ${deviceId}`);
    } else {
      const noIdMsg = 'No device ID available for Crashlytics';
      console.warn(`⚠️ ${noIdMsg}`);
      log(crashlyticsInstance, `⚠️ ${noIdMsg}`);
    }

    log(crashlyticsInstance, `📊 Session: ${sessionId} | User: ${deviceId || 'NONE'}`);

    // NOTE: We do NOT set Clarity user ID or tags here because Clarity hasn't been initialized yet!
    // The deviceId and sessionId will be passed to initializeClarity() which will set them
    // at the correct time (right after Clarity.initialize())

    console.log(`🔗 Session correlation initialized: ${sessionId}`);
    console.log(`👤 User ID: ${deviceId || 'NONE - using session ID as fallback'}`);
    console.log(`⏰ Clarity User ID will be set after Clarity initialization`);

    // Return both sessionId and deviceId for use in Clarity initialization
    return { sessionId, deviceId: deviceId || sessionId };
  } catch (error) {
    console.error('❌ Failed to initialize session correlation:', error);
    console.error('Stack:', (error as Error).stack);
    return null;
  }
};

/**
 * Update session with Clarity's native session ID
 * Call this from Clarity.startNewSession callback
 *
 * Note: Clarity session URL format is:
 * https://clarity.microsoft.com/player/{projectId}/{sessionId1}/{sessionId2}/?ss={timestamp}&sd={duration}
 *
 * The full URL can be found in Clarity dashboard by opening the session.
 * We store both the session ID and construct a base URL for reference.
 */
export const linkClaritySession = (claritySessionId: string, clarityProjectId?: string) => {
  if ((__DEV__ && !FORCE_ENABLE_IN_DEV) || !currentSession) return;

  try {
    // Update current session
    currentSession.claritySessionId = claritySessionId;
    storage.set('current_session', JSON.stringify(currentSession));

    // Cross-link: Set Clarity session ID in Crashlytics
    setAttribute(crashlyticsInstance, 'clarity_session_id', claritySessionId);

    // Cross-link: Set our session ID in Clarity for easy searching
    Clarity.setCustomTag('crashlytics_session', currentSession.sessionId);
    Clarity.setCustomTag('clarity_session_id', claritySessionId);

    console.log(`🔗 Clarity session linked: ${claritySessionId}`);
  } catch (error) {
    console.error('Failed to link Clarity session:', error);
  }
};

/**
 * Manually fetch and link Clarity session ID
 * Use this if the startNewSession callback doesn't fire
 */
export const manuallyLinkClaritySession = async (clarityProjectId?: string) => {
  if ((__DEV__ && !FORCE_ENABLE_IN_DEV) || !currentSession) {
    console.warn('Cannot link Clarity session: correlation not enabled');
    return null;
  }

  try {
    console.log('🔍 Debugging Clarity API...');
    console.log('Available Clarity methods:', Object.keys(Clarity));

    // Try different possible methods to get session ID
    const clarityMethods = [
      'getCurrentSessionId',
      'getSessionId',
      'sessionId',
      'currentSessionId',
      'getCurrentSession',
      'getSession',
    ];

    for (const methodName of clarityMethods) {
      const method = (Clarity as any)[methodName];
      console.log(`  ${methodName}:`, typeof method);

      if (typeof method === 'function') {
        try {
          console.log(`  Trying ${methodName}()...`);
          const result = await method();
          console.log(`  ${methodName}() returned:`, result);

          if (result && typeof result === 'string') {
            console.log(`📹 Clarity session found via ${methodName}: ${result}`);
            linkClaritySession(result, clarityProjectId);
            return result;
          }
        } catch (e) {
          console.log(`  ${methodName}() failed:`, e);
        }
      }
    }

    // Check if it's a property instead of a method
    if ((Clarity as any).sessionId) {
      const sessionId = (Clarity as any).sessionId;
      console.log(`📹 Clarity sessionId property found: ${sessionId}`);
      if (typeof sessionId === 'string') {
        linkClaritySession(sessionId, clarityProjectId);
        return sessionId;
      }
    }

    console.warn('❌ No way to retrieve Clarity session ID found');
    console.warn('💡 Clarity will still track this session with custom tags');
    console.warn('   You can search Clarity by: session_id = "' + currentSession.sessionId + '"');

    return null;
  } catch (error) {
    console.error('Failed to manually link Clarity session:', error);
    return null;
  }
};

/**
 * Update session activity timestamp
 */
export const updateSessionActivity = () => {
  if ((__DEV__ && !FORCE_ENABLE_IN_DEV) || !currentSession) return;

  currentSession.lastActivity = new Date().toISOString();
  storage.set('current_session', JSON.stringify(currentSession));
};

/**
 * Log a crash and increment counter
 */
export const logCrashInSession = (crashType: 'crash' | 'anr' | 'error', errorMessage: string) => {
  if ((__DEV__ && !FORCE_ENABLE_IN_DEV) || !currentSession) return;

  try {
    // Increment counters
    if (crashType === 'error') {
      currentSession.errorCount++;
    } else {
      currentSession.crashCount++;
    }

    // Update activity
    updateSessionActivity();

    // Store crash metadata
    const crashId = `${crashType}_${Date.now()}`;

    // Log to Crashlytics with correlation
    setAttribute(crashlyticsInstance, 'crash_id', crashId);
    setAttribute(crashlyticsInstance, 'crash_type', crashType);
    setAttribute(crashlyticsInstance, 'total_crashes_in_session', currentSession.crashCount.toString());
    setAttribute(crashlyticsInstance, 'total_errors_in_session', currentSession.errorCount.toString());
    log(crashlyticsInstance, `💥 ${crashType.toUpperCase()}: ${errorMessage} (ID: ${crashId})`);

    // Tag in Clarity for filtering
    Clarity.setCustomTag('crash_occurred', 'true');
    Clarity.setCustomTag('crash_type', crashType);
    Clarity.setCustomTag('crash_id', crashId);
    Clarity.setCustomTag('last_crash_message', errorMessage.substring(0, 100)); // First 100 chars

    // Save to MMKV
    storage.set('current_session', JSON.stringify(currentSession));

    // Store crash history
    const crashHistory = storage.getString('crash_history') || '[]';
    const crashes = JSON.parse(crashHistory);
    crashes.push({
      crashId,
      sessionId: currentSession.sessionId,
      claritySessionId: currentSession.claritySessionId,
      type: crashType,
      message: errorMessage,
      timestamp: new Date().toISOString(),
    });

    // Keep only last 100 crashes
    if (crashes.length > 100) {
      crashes.splice(0, crashes.length - 100);
    }

    storage.set('crash_history', JSON.stringify(crashes));

    console.log(`💥 Crash logged: ${crashId} in session ${currentSession.sessionId}`);

    return crashId;
  } catch (error) {
    console.error('Failed to log crash in session:', error);
    return null;
  }
};

/**
 * Get current session metadata
 */
export const getCurrentSession = (): SessionMetadata | null => {
  if (!currentSession) {
    const stored = storage.getString('current_session');
    if (stored) {
      currentSession = JSON.parse(stored);
    }
  }
  return currentSession;
};

/**
 * Get crash history for correlation lookup
 */
export const getCrashHistory = (): any[] => {
  try {
    const history = storage.getString('crash_history') || '[]';
    return JSON.parse(history);
  } catch {
    return [];
  }
};

/**
 * Find Clarity session ID for a specific crash ID
 * Returns the session ID, which you can use to search in Clarity dashboard
 */
export const findClaritySessionForCrash = (crashId: string): string | null => {
  const history = getCrashHistory();
  const crash = history.find((c) => c.crashId === crashId);

  return crash?.claritySessionId || null;
};

/**
 * Enhanced error logging with automatic correlation
 */
export const logCorrelatedError = (
  error: Error,
  context: string,
  severity: 'fatal' | 'error' | 'warning' = 'error'
) => {
  if (__DEV__ && !FORCE_ENABLE_IN_DEV) {
    console.error(`[${context}]`, error);
    return null;
  }

  try {
    // Log crash in session
    const crashId = logCrashInSession('error', error.message);

    // Add correlation to error
    setAttribute(crashlyticsInstance, 'error_severity', severity);
    setAttribute(crashlyticsInstance, 'error_context', context);

    // Log with full stack trace
    if (severity === 'fatal') {
      recordError(crashlyticsInstance, error, context);
      Clarity.setCustomTag('fatal_error_occurred', 'true');
    } else {
      log(crashlyticsInstance, `⚠️ ${severity.toUpperCase()}: ${context} - ${error.message}`);
    }

    return crashId;
  } catch (err) {
    console.error('Failed to log correlated error:', err);
    return null;
  }
};

/**
 * Session Report - Print correlation info for debugging
 */
export const printSessionReport = () => {
  const session = getCurrentSession();
  const history = getCrashHistory();

  console.log('\n=== SESSION CORRELATION REPORT ===');
  console.log('Current Session:', session);
  console.log('\nCrash History (last 10):');
  console.log(history.slice(-10));
  console.log('\n📍 How to find this session:');
  console.log('\n🔥 In Crashlytics:');
  console.log(`   Search for: session_id = "${session?.sessionId}"`);
  console.log('\n📹 In Clarity:');
  console.log('   1. Go to Clarity dashboard');
  console.log('   2. Click "Sessions"');
  console.log(`   3. Filter by custom tag: session_id = "${session?.sessionId}"`);
  if (session?.claritySessionId) {
    console.log(`   4. Or search for Clarity session ID: ${session.claritySessionId}`);
  }
  console.log('==================================\n');
};

/**
 * Reset session (call on app restart or significant lifecycle event)
 */
export const endSession = () => {
  if (!currentSession) return;

  try {
    // Log session end
    log(crashlyticsInstance, `📊 Session ended: ${currentSession.sessionId} (${currentSession.crashCount} crashes, ${currentSession.errorCount} errors)`);

    Clarity.setCustomTag('session_ended', new Date().toISOString());
    Clarity.setCustomTag('total_crashes', currentSession.crashCount.toString());
    Clarity.setCustomTag('total_errors', currentSession.errorCount.toString());

    // Archive session
    const sessionHistory = storage.getString('session_history') || '[]';
    const sessions = JSON.parse(sessionHistory);
    sessions.push({
      ...currentSession,
      endTime: new Date().toISOString(),
    });

    // Keep only last 50 sessions
    if (sessions.length > 50) {
      sessions.splice(0, sessions.length - 50);
    }

    storage.set('session_history', JSON.stringify(sessions));

    console.log(`📊 Session ended: ${currentSession.sessionId}`);

    // Clear current session
    currentSession = null;
    storage.delete('current_session');
  } catch (error) {
    console.error('Failed to end session:', error);
  }
};

/**
 * Helper: Generate searchable crash report
 */
export const generateCrashReport = (error: Error, additionalContext?: any) => {
  const session = getCurrentSession();

  return {
    sessionId: session?.sessionId,
    claritySessionId: session?.claritySessionId,
    errorMessage: error.message,
    errorStack: error.stack,
    timestamp: new Date().toISOString(),
    context: additionalContext,

    // Instructions for investigation
    instructions: {
      crashlytics: `Search Crashlytics for: session_id = "${session?.sessionId}"`,
      clarity: session?.sessionId
        ? `Go to Clarity dashboard → Filter sessions → Custom tag: session_id = "${session.sessionId}"`
        : 'Clarity session not available',
      clarityAlt: session?.claritySessionId
        ? `Or search by Clarity session ID: ${session.claritySessionId}`
        : null,
    },
  };
};
