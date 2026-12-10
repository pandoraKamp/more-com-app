import { useEffect, useState, useCallback, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import remoteConfig, { activate, getRemoteConfig, onConfigUpdate } from '@react-native-firebase/remote-config';
import { getVersion } from 'react-native-device-info';

// Default values - used when remote config hasn't fetched yet or is unavailable
const REMOTE_CONFIG_DEFAULTS = {
  // In-app review feature
  in_app_review_enabled: false,
  in_app_review_enabled_ios: true,
  in_app_review_enabled_android: true,
  in_app_review_delay_ms: 4000,
  in_app_review_comment_enabled: false,
  // Share tickets feature; read through isShareTicketsEnabled() in helpers/shareTicketsFlag.ts
  share_tickets_enabled: true,
  // Vodafone 1+1 banner on the home video carousel
  vodafone_banner_enabled: true,
  // Allwyn «Νιώθω» banner on Home, above Popular. Off until it is enabled in the console
  allwyn_banner_enabled: false,
};

export type RemoteConfigKeys = keyof typeof REMOTE_CONFIG_DEFAULTS;

// ─── Real-time updates (one subscription shared by every hook instance) ─────
// Values published in the console arrive within seconds, bypassing the 1h fetch
// interval. Each activation bumps `configVersion`, so mounted screens re-read flags.
let configVersion = 0;
const versionListeners = new Set<() => void>();
let unsubscribeRealtime: (() => void) | null = null;

const notifyConfigChanged = () => {
  configVersion += 1;
  versionListeners.forEach((listener) => listener());
};

const subscribeToConfigVersion = (listener: () => void) => {
  versionListeners.add(listener);
  if (!unsubscribeRealtime) {
    const config = getRemoteConfig();
    unsubscribeRealtime = onConfigUpdate(config, {
      next: async () => {
        try {
          await activate(config);
          notifyConfigChanged();
        } catch (error) {
          console.warn('Remote Config activate after update failed:', error);
        }
      },
      error: (error) => console.warn('Remote Config real-time updates failed:', error),
      complete: () => {},
    });
  }
  return () => {
    versionListeners.delete(listener);
    if (versionListeners.size === 0 && unsubscribeRealtime) {
      unsubscribeRealtime();
      unsubscribeRealtime = null;
    }
  };
};

const getConfigVersion = () => configVersion;

/** Compares dotted versions numerically ("1.10.0" > "1.9.2"). */
const isVersionLower = (current: string, required: string): boolean => {
  const a = current.split('.').map((n) => parseInt(n, 10) || 0);
  const b = required.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff < 0;
  }
  return false;
};

/**
 * Hook to manage Firebase Remote Config
 * Fetches and activates remote config values on mount, and listens for real-time
 * updates. `configVersion` changes whenever new values are activated: include it in
 * the deps of any memo/effect that reads a flag, so it is re-read without a cold start.
 */
const useRemoteConfig = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const configVersion = useSyncExternalStore(subscribeToConfigVersion, getConfigVersion);

  useEffect(() => {
    const initRemoteConfig = async () => {
      try {
        // Set default values
        await remoteConfig().setDefaults(REMOTE_CONFIG_DEFAULTS);

        // Set minimum fetch interval (0 for development, 3600 for production)
        await remoteConfig().setConfigSettings({
          minimumFetchIntervalMillis: __DEV__ ? 0 : 3600000, // 1 hour in production
        });

        // Fetch and activate; tell other mounted screens if values changed
        const activated = await remoteConfig().fetchAndActivate();
        if (activated) notifyConfigChanged();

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
    const currentVersion = getVersion()?.toString() ?? '';
    const shouldPromptUpdate = !!minimumRequiredVersion && isVersionLower(currentVersion, minimumRequiredVersion);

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

  const isAllwynBannerEnabled = useCallback((): boolean => {
    return remoteConfig().getBoolean('allwyn_banner_enabled');
  }, []);

  return {
    isLoading,
    isInitialized,
    configVersion,
    isInAppReviewEnabled,
    getInAppReviewDelayMs,
    isInAppReviewCommentEnabled,
    isVodafoneBannerEnabled,
    isAllwynBannerEnabled,
    refresh,
    shouldPromptUpdate,
  };
};

export default useRemoteConfig;
