import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useUserStore } from '@store';

import MainNavigator from './MainNavigator';
import OnboardingStack from './OnboardingStack';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const hasCompletedOnboarding = useUserStore((s) => s.hasCompletedOnboarding);
  const phase = hasCompletedOnboarding ? 'app' : 'onboarding';

  return (
    <NavigationContainer>
      <Stack.Navigator
        key={phase}
        initialRouteName={phase === 'app' ? 'App' : 'Onboarding'}
        screenOptions={{ headerShown: false }}
      >
        {hasCompletedOnboarding ? (
          <Stack.Screen name="App" component={MainNavigator} />
        ) : (
          <Stack.Screen name="Onboarding" component={OnboardingStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
