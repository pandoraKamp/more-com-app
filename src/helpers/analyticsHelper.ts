import { getAnalytics, logEvent as firebaseLogEvent } from '@react-native-firebase/analytics';

const MAX_PARAM_VALUE_LENGTH = 100;

const truncate = (value: string, maxLength: number = MAX_PARAM_VALUE_LENGTH): string => {
  if (value.length <= maxLength) return value;
  return value.substring(0, maxLength - 3) + '...';
};

const sanitizeValue = (value: any): string => {
  if (value === null || value === undefined) return 'null';
  if (typeof value === 'string') return truncate(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  try {
    return truncate(JSON.stringify(value));
  } catch {
    return 'parse_error';
  }
};

export const formatApiErrorParams = (error: any, requestData?: any) => {
  const params: Record<string, string> = {
    error_message: sanitizeValue(error?.message),
    error_code: sanitizeValue(error?.response?.status || error?.code || 'unknown'),
  };

  if (error?.response?.data) {
    params.response_data = sanitizeValue(error.response.data);
  }

  if (requestData) {
    params.request_data = sanitizeValue(requestData);
  }

  return params;
};

/**
 * Log an event to Firebase Analytics
 * In development mode, logs to console instead of sending to Firebase
 */
export const logEvent = async (eventName: string, params?: { [key: string]: any }) => {
  try {
    if (__DEV__) {
      console.log(`[Firebase Analytics] Event logged: ${eventName}`, params || {});
    } else {
      await firebaseLogEvent(getAnalytics(), eventName, params);
    }
  } catch (error) {
    if (__DEV__) {
      console.error(`[Firebase Analytics] Error logging event ${eventName}:`, error);
    }
  }
};
