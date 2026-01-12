import { PropsWithChildren, useCallback, useEffect, useRef, useState } from 'react';
import Intercom from '@intercom/intercom-react-native';
import RNBootSplash from 'react-native-bootsplash';
import LottieView from 'lottie-react-native';
import { Platform } from 'react-native';

import { useUserStore } from '@store';
import { getUserLocale } from '@utils/localizationUtils';

import SplashScreen from '@screens/SplashScreen';
import useInitialize from './src/hooks/useInitialize';

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { selectedLanguage } = useUserStore();
  const [isSplashDone, setIsSplashDone] = useState(false);
  const { user } = useInitialize();
  const ref = useRef<LottieView>(null);

  const updateUserParameters = useCallback(async () => {
    const userLocale = getUserLocale(selectedLanguage);
    try {
      await Intercom.updateUser({
        languageOverride: userLocale,
        customAttributes: {
          language_override: userLocale,
          selected_country: userLocale,
          Website: 'More'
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
    const timer = setTimeout(() => {
      if (Platform.OS === 'ios') {
        RNBootSplash.hide({ fade: true })?.then(() => ref?.current?.play());
      } else {
        // Android: hide boot splash immediately
        RNBootSplash.hide({ fade: true });
      }
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  return isSplashDone ? <>{children}</> : <SplashScreen ref={ref} onAnimationFinish={() => setIsSplashDone(true)} />;
}
