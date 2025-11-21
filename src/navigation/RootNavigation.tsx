import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useUserStore } from '@store';
import { View } from 'react-native';

import MainNavigator from './MainNavigator';
import OnboardingStack from './OnboardingStack';

import { linking } from './linking';
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const hasCompletedOnboarding = useUserStore((s) => s.hasCompletedOnboarding);
  // wait for zustand-persist hydration before deciding the initial route
  const [hydrated, setHydrated] = React.useState(useUserStore.persist.hasHydrated());

  useEffect(() => {
    const unsub = useUserStore.persist.onFinishHydration(() => setHydrated(true));
    return unsub;
  }, []);

  // optional: show splash/blank until hydrated to avoid flicker
  if (!hydrated) return null;


  return (
    <NavigationContainer linking={linking} fallback={<View style={{ flex: 1,backgroundColor: Theme.colors.purple[500] }} />}>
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
