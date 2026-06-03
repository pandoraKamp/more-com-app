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
  const timestamp = now.toISOString().replace(/[-:]/g, '').replace('T', '_').split('.')[0];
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
        deviceId =
          (await DeviceInfo.getAndroidId?.()) ||
          (await DeviceInfo.getUniqueIdSync?.()) ||
          DeviceInfo.getDeviceId?.() ||
          sessionId; // Ultimate fallback: use session ID

        const fallbackMsg = `Fallback device ID: ${deviceId}`;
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
    } else {
      const noIdMsg = 'No device ID available for Crashlytics';
      console.warn(`⚠️ ${noIdMsg}`);
      log(crashlyticsInstance, `⚠️ ${noIdMsg}`);
    }

    log(crashlyticsInstance, `📊 Session: ${sessionId} | User: ${deviceId || 'NONE'}`);

    // NOTE: We do NOT set Clarity user ID or tags here because Clarity hasn't been initialized yet!
    // The deviceId and sessionId will be passed to initializeClarity() which will set them
    // at the correct time (right after Clarity.initialize())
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
  } catch (error) {
    console.error('Failed to link Clarity session:', error);
  }
};
