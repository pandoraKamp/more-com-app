//Libraries
import React from 'react';
import { StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';

//store
import { useUserStore } from '@store';

// screens
import CookiesScreen from '@screens/Onboarding/CookiesScreen';
import OnboardingScreen from '@screens/Onboarding/OnboardingScreen';

//theme
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();

export default function OnboardingStack() {
  const { hasAcceptedCookies } = useUserStore();
  return (
    <Stack.Navigator
      screenOptions={{ headerShown: false }}
      initialRouteName={hasAcceptedCookies ? 'OnboardingScreen' : 'Cookies'}
    >
      <Stack.Screen
        name="Cookies"
        component={CookiesScreen}
        options={{
          animation: 'none',
        }}
      />
      <Stack.Screen
        name="OnboardingScreen"
        component={OnboardingScreen}
        options={{
          animation: 'none',
        }}
      />
    </Stack.Navigator>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.grey[200],
  },
});
