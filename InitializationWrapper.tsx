import { PropsWithChildren, createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Intercom from '@intercom/intercom-react-native';
import RNBootSplash from 'react-native-bootsplash';
import LottieView from 'lottie-react-native';
import { Animated, InteractionManager } from 'react-native';

import { useUserStore } from '@store';
import { getUserLocale } from '@utils/localizationUtils';

import SplashScreen from '@screens/SplashScreen';

const SPLASH_FADE_DURATION = 250;

type SplashContextValue = {
  isSplashDone: boolean;
  onNavReady: () => void;
  onNavUnready: () => void;
};

export const SplashContext = createContext<SplashContextValue>({
  isSplashDone: false,
  onNavReady: () => {},
  onNavUnready: () => {},
});

export default function InitializationWrapper({ children }: PropsWithChildren) {
  const { selectedLanguage, user } = useUserStore();
  const [isSplashDone, setIsSplashDone] = useState(false);
  const [isSplashReady, setIsSplashReady] = useState(false);
  const [isOverlayMounted, setIsOverlayMounted] = useState(true);
  const overlayOpacity = useRef(new Animated.Value(1)).current;
  const ref = useRef<LottieView>(null);
  // Refs so imperative fade can check conditions without stale closures
  const isNavReadyRef = useRef(false);
  const isSplashDoneRef = useRef(false);
  const hasFadedRef = useRef(false);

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
          } catch (error) {}
        }
      })();
    });

    return () => task.cancel();
  }, [user, updateUserParameters, selectedLanguage]);

  // Starts the fade imperatively — no React cycle, fires immediately
  const startFade = useCallback(() => {
    if (hasFadedRef.current) return;
    hasFadedRef.current = true;
    Animated.timing(overlayOpacity, {
      toValue: 0,
      duration: SPLASH_FADE_DURATION,
      useNativeDriver: true,
    }).start(() => {
      setIsOverlayMounted(false);
    });
  }, [overlayOpacity]);

  const onSplashReady = useCallback(() => {
    setIsSplashReady(true);
  }, []);

  const onSplashDone = useCallback(() => {
    isSplashDoneRef.current = true;
    setIsSplashDone(true);
    // Start fade immediately if nav is already ready — skips the React setState cycle
    if (isNavReadyRef.current) startFade();
  }, [startFade]);

  const onNavReady = useCallback(() => {
    isNavReadyRef.current = true;
    // Start fade immediately if animation already finished
    if (isSplashDoneRef.current) startFade();
  }, [startFade]);

  // The content that reported ready unmounted (NoInternetScreen on reconnect) — wait for its replacement.
  // After the fade has started this is harmless: startFade runs only once.
  const onNavUnready = useCallback(() => {
    isNavReadyRef.current = false;
  }, []);

  useEffect(() => {
    if (isSplashReady) {
      RNBootSplash.hide({ fade: false });
      ref.current?.play();
    }
  }, [isSplashReady]);

  const contextValue = useMemo(
    () => ({ isSplashDone, onNavReady, onNavUnready }),
    [isSplashDone, onNavReady, onNavUnready],
  );

  return (
    <SplashContext.Provider value={contextValue}>
      {children}
      {isOverlayMounted && (
        <Animated.View
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: overlayOpacity }}
          pointerEvents="auto"
        >
          <SplashScreen ref={ref} onReady={onSplashReady} onAnimationFinish={onSplashDone} />
        </Animated.View>
      )}
    </SplashContext.Provider>
  );
}
