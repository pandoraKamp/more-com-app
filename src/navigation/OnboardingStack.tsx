//Libraries
import React from 'react';
import { StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// screens
import OnboardingScreen from '@screens/Onboarding/OnboardingScreen';

//theme
import SignIn from '@screens/Onboarding/SignIn';
import { ONBOARDING_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

export default function OnboardingStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={ONBOARDING_ROUTES.ONBOARDING_SCREEN}>
      <Stack.Screen
        name={ONBOARDING_ROUTES.ONBOARDING_SCREEN}
        component={OnboardingScreen}
        options={{
          animation: 'fade',
        }}
      />
      <Stack.Screen
        name={ONBOARDING_ROUTES.LOGIN_SCREEN}
        component={SignIn}
        options={{
          animation: 'fade',
        }}
      />
    </Stack.Navigator>
  );
}