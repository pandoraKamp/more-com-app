//Libraries
import React from 'react';
import { StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// screens
import OnboardingScreen from '@screens/Onboarding/OnboardingScreen';

//theme
import { Theme } from '@theme';
import SignIn from '@screens/Onboarding/SignIn';

const Stack = createNativeStackNavigator();

export default function OnboardingStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={'OnboardingScreen'}>
      <Stack.Screen
        name="OnboardingScreen"
        component={OnboardingScreen}
        options={{
          animation: 'fade',
        }}
      />
      <Stack.Screen
        name="LoginScreen"
        component={SignIn}
        options={{
          animation: 'fade',
        }}
      />
    </Stack.Navigator>
  );
}