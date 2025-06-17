//Libraries
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Intercom, { Visibility } from '@intercom/intercom-react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';

//store
import { useAuthStore } from '@store';

// screens
import OrderHistory from '@screens/Orders/OrderHistory';
import OrderDetailsScreen from '@screens/Orders/OrderDetailsScreen';

//theme
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();

export default function OrdersStack() {
  const { isAuthenticated } = useAuthStore();
  const tabBarHeight = useBottomTabBarHeight();

  useFocusEffect(() => {
    Intercom.setLauncherVisibility(Visibility.VISIBLE);
    Intercom.setBottomPadding(Platform.OS === 'ios' ? 40 : tabBarHeight + 120);
  });

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated} tabName={'Orders'}>
      <Stack.Screen
        name="Orders"
        component={OrderHistory}
        options={{
          animation: 'none',
        }}
      />
      <Stack.Screen
        name="OrderDetails"
        component={OrderDetailsScreen}
        options={{
          animation: 'none',
        }}
      />
    </AuthenticatedNavigator>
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
