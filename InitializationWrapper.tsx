import { PropsWithChildren, createContext, useCallback, useEffect, useRef, useState } from 'react';
import Intercom from '@intercom/intercom-react-native';
import RNBootSplash from 'react-native-bootsplash';
import LottieView from 'lottie-react-native';
import { InteractionManager } from 'react-native';

import { useUserStore } from '@store';
import { getUserLocale } from '@utils/localizationUtils';

import SplashScreen from '@screens/SplashScreen';
import useInitialize from './src/hooks/useInitialize';

export const SplashContext = createContext(false);

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { selectedLanguage } = useUserStore();
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [isSplashReady, setIsSplashReady] = useState(false);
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
          Website: 'More',
        },
      });
    } catch (error) {
      throw error;
    }
  }, [selectedLanguage]);

  // If we have an active user on launch set Intercom user
  // Defer to prevent ANR on app startup (especially on Samsung devices)
  useEffect(() => {
    const task = InteractionManager.runAfterInteractions(() => {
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
          }
        }
      })();
    });

    return () => task.cancel();
  }, [user, updateUserParameters, selectedLanguage]);

  const onSplashReady = useCallback(() => setIsSplashReady(true), []);
  const onSplashDone = useCallback(() => setIsSplashDone(true), []);

  useEffect(() => {
    if (isSplashReady) {
      RNBootSplash.hide({ fade: false });
      ref.current?.play();
    }
  }, [isSplashReady]);

  return (
    <SplashContext.Provider value={isSplashDone}>
      {isSplashDone && children}
      {!isSplashDone && (
        <SplashScreen
          ref={ref}
          onReady={onSplashReady}
          onAnimationFinish={onSplashDone}
        />
      )}
    </SplashContext.Provider>
  );
}
