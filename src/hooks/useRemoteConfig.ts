import { useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import remoteConfig from '@react-native-firebase/remote-config';
import { getVersion } from 'react-native-device-info';

// Default values - used when remote config hasn't fetched yet or is unavailable
const REMOTE_CONFIG_DEFAULTS = {
  // In-app review feature
  in_app_review_enabled: false,
  in_app_review_enabled_ios: true,
  in_app_review_enabled_android: true,
  in_app_review_delay_ms: 4000,
  in_app_review_comment_enabled: false,
  // Vodafone 1+1 banner on the home video carousel
  vodafone_banner_enabled: true,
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
   * Check if the user should be prompted to update the app based on remote config values
   */
  const shouldPromptUpdate = useCallback((): { isMandatory: boolean; shouldPrompt: boolean } => {
    const isUpdateMandatory = remoteConfig().getBoolean('update_mandatory');
    const minimumRequiredVersion = remoteConfig().getString('minimum_required_version');
    const currentVersion = getVersion()?.toString();
    const shouldPromptUpdate = currentVersion < minimumRequiredVersion;

    if (!isUpdateMandatory && !minimumRequiredVersion) {
      return { isMandatory: false, shouldPrompt: false };
    }

    if (!shouldPromptUpdate) {
      return { isMandatory: false, shouldPrompt: false };
    }

    return { isMandatory: isUpdateMandatory, shouldPrompt: true };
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

  const getInAppReviewDelayMs = useCallback((): number => {
    return remoteConfig().getNumber('in_app_review_delay_ms');
  }, []);

  const isInAppReviewCommentEnabled = useCallback((): boolean => {
    return remoteConfig().getBoolean('in_app_review_comment_enabled');
  }, []);

  const isVodafoneBannerEnabled = useCallback((): boolean => {
    return remoteConfig().getBoolean('vodafone_banner_enabled');
  }, []);

  return {
    isLoading,
    isInitialized,
    isInAppReviewEnabled,
    getInAppReviewDelayMs,
    isInAppReviewCommentEnabled,
    isVodafoneBannerEnabled,
    refresh,
    shouldPromptUpdate,
  };
};

export default useRemoteConfig;
