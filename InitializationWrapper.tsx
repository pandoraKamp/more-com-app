import { PropsWithChildren, useCallback, useEffect, useRef, useState } from 'react';
import Intercom from '@intercom/intercom-react-native';
import RNBootSplash from 'react-native-bootsplash';
import LottieView from 'lottie-react-native';
import { Platform } from 'react-native';

import { useAuthStore, useUserStore } from '@store';
import { getUserLocale } from '@utils/localizationUtils';

import SplashScreen from '@screens/SplashScreen';
import useInitialize from './src/hooks/useInitialize';

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { selectedLanguage } = useUserStore();
  const [isSplashDone, setIsSplashDone] = useState(false);
  const { refresh } = useAuthStore();
  const { user } = useInitialize();
  const ref = useRef<LottieView>(null);
  // If we have the user's tokens we can log them in
  // Only refresh once on mount, not on every refresh function change
  useEffect(() => {
    (async () => {
      await refresh();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateUserParameters = useCallback(async () => {
    const userLocale = getUserLocale(selectedLanguage);
    try {
      await Intercom.updateUser({
        languageOverride: userLocale,
        customAttributes: {
          language_override: userLocale,
          selected_country: userLocale,
        },
      });
    } catch (error) {
      throw error;
    }
  }, [selectedLanguage]);

  // If we have an active user on launch set Intercom user
  useEffect(() => {
    (async () => {
      if (user) {
        try {
          await Intercom.logout();
          await Intercom.loginUserWithUserAttributes({
            email: user.email,
            userId: user.id,
            name: user.firstName,
          });

          await updateUserParameters();
        } catch (error) {
          await updateUserParameters();
        }
      } else {
        try {
          await Intercom.logout();
          await Intercom.loginUnidentifiedUser();
          await updateUserParameters();
        } catch (error) {
          console.log(error);
        }
      }
    })();
  }, [user, updateUserParameters, selectedLanguage]);

  // Hide bootsplash and start lottie animation once component mounts
  useEffect(() => {
    // Small delay to ensure React has rendered the SplashScreen first
    if (Platform.OS === 'ios') {
      const timer = setTimeout(() => {
        RNBootSplash.hide({ fade: true })?.then(() => ref?.current?.play());
      }, 100);
      return () => clearTimeout(timer);
    }

    RNBootSplash.hide({ fade: true })?.then(() => ref?.current?.play());
  }, []);

  return isSplashDone ? <>{children}</> : <SplashScreen ref={ref} onAnimationFinish={() => setIsSplashDone(true)} />;
}
