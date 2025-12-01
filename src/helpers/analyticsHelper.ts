import analytics from '@react-native-firebase/analytics';

/**
 * Log an event to Firebase Analytics
 * In development mode, logs to console instead of sending to Firebase
 */

export const logEvent = async (eventName: string, params?: { [key: string]: any }) => {
  try {
    if (__DEV__) {
      console.log(`📊 [Firebase Analytics] Event logged: ${eventName}`, params || {});
    } else {
      await analytics().logEvent(eventName, params);
    }
  } catch (error) {
    if (__DEV__) {
      console.error(`❌ [Firebase Analytics] Error logging event ${eventName}:`, error);
    }
  }
};
