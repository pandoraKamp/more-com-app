//Libraries
import React from 'react';
import { StyleSheet } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

//store
import { useAuthStore } from '@store';

// screens
import OrderHistory from '@screens/Orders/OrderHistory';

//theme
import { Theme } from '@theme';

const Stack = createNativeStackNavigator();


export default function OrdersStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated}>
      <Stack.Screen name="Orders" component={OrderHistory} />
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
