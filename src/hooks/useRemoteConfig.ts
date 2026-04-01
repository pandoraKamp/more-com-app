import { useEffect, useState, useCallback } from 'react';
import { Alert, Platform } from 'react-native';
import remoteConfig from '@react-native-firebase/remote-config';

// Default values - used when remote config hasn't fetched yet or is unavailable
const REMOTE_CONFIG_DEFAULTS = {
  // In-app review feature
  in_app_review_enabled: false,
  in_app_review_enabled_ios: true,
  in_app_review_enabled_android: true,
};

export type RemoteConfigKeys = keyof typeof REMOTE_CONFIG_DEFAULTS;

/**
 * Hook to manage Firebase Remote Config
 * Fetches and activates remote config values on mount
 */
const useRemoteConfig = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    const initRemoteConfig = async () => {
      try {
        // Set default values
        await remoteConfig().setDefaults(REMOTE_CONFIG_DEFAULTS);

        // Set minimum fetch interval (0 for development, 3600 for production)
        await remoteConfig().setConfigSettings({
          minimumFetchIntervalMillis: __DEV__ ? 0 : 3600000, // 1 hour in production
        });

        // Fetch and activate
        await remoteConfig().fetchAndActivate();

        setIsInitialized(true);
      } catch (error) {
        console.warn('Remote Config initialization failed:', error);
        // Still mark as initialized so app can use defaults
        setIsInitialized(true);
      } finally {
        setIsLoading(false);
      }
    };

    initRemoteConfig();
  }, []);

  /**
   * Check if in-app review is enabled for the current platform
   */
  const isInAppReviewEnabled = useCallback((): boolean => {
    const globalEnabled = remoteConfig().getBoolean('in_app_review_enabled');
    Alert.alert('Remote Config - in_app_review_enabled', globalEnabled ? 'true' : 'false');
    if (!globalEnabled) {
      return false;
    }

    // Check platform-specific flag
    if (Platform.OS === 'ios') {
      return remoteConfig().getBoolean('in_app_review_enabled_ios');
    }

    return remoteConfig().getBoolean('in_app_review_enabled_android');
  }, []);

  /**
   * Force refresh remote config values
   */
  const refresh = useCallback(async (): Promise<void> => {
    try {
      await remoteConfig().fetch(0); // Force fetch ignoring cache
      await remoteConfig().activate();
    } catch (error) {
      console.warn('Remote Config refresh failed:', error);
    }
  }, []);

  return {
    isLoading,
    isInitialized,
    isInAppReviewEnabled,
    refresh,
  };
};

export default useRemoteConfig;
