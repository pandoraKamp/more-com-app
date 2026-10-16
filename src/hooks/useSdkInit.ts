import { useEffect, useRef } from 'react';
import { InteractionManager, Platform } from 'react-native';
import DeviceInfo from 'react-native-device-info';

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

  // Crashlytics, Analytics, Clarity — deferred to avoid ANR on Samsung devices
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
      setTimeout(async () => {
        const correlationData = await initializeCrashlytics(user?.userName);
        initializeAnalytics(user?.userName);
        initializeClarity(correlationData, user?.userName);
      }, 500);
    });

    return () => task.cancel();
  }, [user]);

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
