import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useUserStore } from '@store';

import MainNavigator from './MainNavigator';
import OnboardingStack from './OnboardingStack';

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const hasCompletedOnboarding = useUserStore((s) => s.hasCompletedOnboarding);

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {hasCompletedOnboarding ? (
          <Stack.Screen name="App" component={MainNavigator} options={{ animation: 'none' }}/>
        ) : (
          <Stack.Screen name="Onboarding" component={OnboardingStack} options={{ animation: 'none' }}/>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
