import React, { useEffect, useRef } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useUserStore } from '@store';
import { View } from 'react-native';
import messaging from '@react-native-firebase/messaging';

import { handleNotificationNavigation } from '../helpers/deeplinkHelpers';
import { logEvent } from '../helpers/analyticsHelper';

import MainNavigator from './MainNavigator';
import OnboardingStack from './OnboardingStack';

import { linking } from './linking';
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const hasCompletedOnboarding = useUserStore((s) => s.hasCompletedOnboarding);
  // wait for zustand-persist hydration before deciding the initial route
  const [hydrated, setHydrated] = React.useState(useUserStore.persist.hasHydrated());
  const navigationRef = useRef<any>(null);

  useEffect(() => {
    const unsub = useUserStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, []);

  // Handle notification taps
  useEffect(() => {
    // Handle notification tap when app is in background
    const unsubscribeOnNotificationOpenedApp = messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log('Notification caused app to open from background:', remoteMessage);
      logEvent('push_notification_open', {
        campaign_id: remoteMessage?.data?.id || 'unknown',
      });
      handleNotificationNavigation(navigationRef, remoteMessage);
    });

    // Handle notification tap when app was completely closed (killed state)
    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) {
          console.log('Notification caused app to open from quit state:', remoteMessage);
          logEvent('push_notification_open', {
            campaign_id: remoteMessage?.data?.id || 'unknown',
          });
          handleNotificationNavigation(navigationRef, remoteMessage);
        }
      });

    return unsubscribeOnNotificationOpenedApp;
  }, []);

  // optional: show splash/blank until hydrated to avoid flicker
  if (!hydrated) return null;

  return (
    <NavigationContainer
      ref={navigationRef}
      linking={linking as any}
      fallback={<View style={{ flex: 1, backgroundColor: Theme.colors.purple[500] }} />}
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
