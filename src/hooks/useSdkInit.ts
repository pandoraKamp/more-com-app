import { useEffect, useRef } from 'react';
import { InteractionManager, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';
import { getCrashlytics, setUserId as setCrashlyticsUserId } from '@react-native-firebase/crashlytics';

import { useUserStore } from '@store';
import {
  initializeCrashlytics,
  initializeAnalytics,
  initializeFacebookSDK,
  initializeClarity,
  initializeTikTokSDK,
} from '../helpers/sdkInitializers';

export default function useSdkInit() {
  const { user, setIsHuaweiDevice } = useUserStore();
  const metaSdkInitialized = useRef(false);
  const coreSdksInitialized = useRef(false);
  const userName = user?.userName;
  const userNameRef = useRef(userName);
  userNameRef.current = userName;

  // Crashlytics, Analytics, Clarity — once per app start, deferred to avoid ANR on Samsung devices.
  // Must not depend on `user`: Profile/Orders/etc. store a fresh user object on every fetch, which used to
  // re-run all three (an extra app_launch each time — 6-10 per session in 1.5.3).
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      setTimeout(async () => {
        if (coreSdksInitialized.current) return;
        coreSdksInitialized.current = true;
        const correlationData = await initializeCrashlytics(userNameRef.current);
        initializeAnalytics();
        initializeClarity(correlationData, userNameRef.current);
      }, 500);
    });

    return () => task.cancel();
  }, []);

  // Keep the Crashlytics user in sync on login/logout without re-initializing anything
  useEffect(() => {
    if (!coreSdksInitialized.current) return;
    setCrashlyticsUserId(getCrashlytics(), userName ?? '');
  }, [userName]);

  // Facebook + TikTok — initialized once; Android waits for interactions to avoid ANR
  useEffect(() => {
    if (metaSdkInitialized.current) return;
    metaSdkInitialized.current = true;

    if (Platform.OS === 'android') {
      InteractionManager.runAfterInteractions(() => {
        setTimeout(() => {
          initializeFacebookSDK();
          initializeTikTokSDK(user?.userName);
        }, 1000);
      });
    } else {
      initializeFacebookSDK();
      initializeTikTokSDK(user?.userName);
    }
  }, []);

  // Huawei device detection
  useEffect(() => {
    DeviceInfo.getManufacturer().then((m) => {
      setIsHuaweiDevice(m.toLowerCase() === 'huawei');
    });
  }, []);
}
