import React, { useContext, useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useUserStore } from '@store';
import { View, Platform } from 'react-native';
import { SplashContext } from '../../InitializationWrapper';
import { getMessaging, onNotificationOpenedApp, getInitialNotification } from '@react-native-firebase/messaging';

import { handleNotificationNavigation } from '../helpers/deeplinkHelpers';
import { logPushNotificationOpen } from '../helpers/analyticsHelper';
import { navigationRef, trackNavigationStateChange } from '../helpers/navigationTracking';
import { logLifecycleEvent } from '../helpers/breadcrumbs';

import MainNavigator from './MainNavigator';
import OnboardingStack from './OnboardingStack';

import { linking, getLaunchURL } from './linking';
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { onNavReady } = useContext(SplashContext);
  const hasCompletedOnboarding = useUserStore((s) => s.hasCompletedOnboarding);
  // wait for zustand-persist hydration before deciding the initial route
  const [hydrated, setHydrated] = React.useState(useUserStore.persist.hasHydrated());
  const pendingNotificationRef = useRef<any>(null);
  const navigationReadyRef = useRef(false);

  useEffect(() => {
    const unsub = useUserStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, []);

  // Handle notification taps
  useEffect(() => {
    const messagingInstance = getMessaging();

    // Handle notification tap when app is in background
    const unsubscribeOnNotificationOpenedApp = onNotificationOpenedApp(messagingInstance, (remoteMessage) => {
      console.log('Notification caused app to open from background:', remoteMessage);
      logPushNotificationOpen(remoteMessage);
      handleNotificationNavigation(navigationRef, remoteMessage, false);
    });

    // Handle notification tap when app was completely closed (killed state), on both platforms.
    // On Android an FCM notification tap starts the app with the launcher intent: the deeplink is in the
    // notification's extras, not the intent's URL, so getInitialURL (linking config) returns null and
    // can't navigate. Only when the launch intent itself carries a URL does the linking config handle
    // it, and we skip here to avoid navigating twice.
    getInitialNotification(messagingInstance)
      .then(async (remoteMessage) => {
        if (!remoteMessage) return;
        console.log('Notification caused app to open from quit state:', remoteMessage);
        logPushNotificationOpen(remoteMessage);
        // Reuses the linking config's lookup instead of calling Linking.getInitialURL() a second time
        if (Platform.OS === 'android' && (await getLaunchURL())) return;
        // If navigation is already ready, navigate immediately; otherwise store for onReady
        if (navigationReadyRef.current) {
          handleNotificationNavigation(navigationRef, remoteMessage, true);
        } else {
          pendingNotificationRef.current = remoteMessage;
        }
      })
      .catch((error) => {
        console.warn('Failed to get initial notification:', error);
      });

    return unsubscribeOnNotificationOpenedApp;
  }, []);

  // Handle pending notification after navigation is ready
  const handleNavigationReady = React.useCallback(() => {
    logLifecycleEvent('active');
    navigationReadyRef.current = true;
    onNavReady();
    // onStateChange doesn't fire for the initial route, so record the first screen here
    trackNavigationStateChange();

    if (pendingNotificationRef.current) {
      handleNotificationNavigation(navigationRef, pendingNotificationRef.current, true);
      pendingNotificationRef.current = null;
    }
  }, [onNavReady]);

  // optional: show splash/blank until hydrated to avoid flicker
  if (!hydrated) return null;

  return (
    <NavigationContainer
      ref={navigationRef}
      linking={linking as any}
      fallback={<View style={{ flex: 1, backgroundColor: Theme.colors.white }} />}
      onReady={handleNavigationReady}
      onStateChange={trackNavigationStateChange}
    >
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {hasCompletedOnboarding ? (
          <Stack.Screen name="App" component={MainNavigator} options={{ animation: 'fade' }} />
        ) : (
          <Stack.Screen name="Onboarding" component={OnboardingStack} options={{ animation: 'fade' }} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
