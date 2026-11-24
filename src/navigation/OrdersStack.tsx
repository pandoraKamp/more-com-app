//Libraries
import React from 'react';
import { StyleSheet } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

//store
import { useAuthStore } from '@store';

// screens
import OrderHistory from '@screens/Orders/OrderHistory';
import EventDetailsScreen from '@screens/Home/EventDetailsScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';
import SharedOrderScreen from '@screens/SharedOrder/SharedOrderScreen';

//theme
import { Theme } from '@theme';
import { RESERVATION_ROUTES, ORDERS_ROUTES, COMMON_ROUTES, SHARE_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

export default function OrdersStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated} tabName={ORDERS_ROUTES.ORDERS}>
      <Stack.Screen
        name={ORDERS_ROUTES.ORDERS}
        component={OrderHistory}
        options={{
          animation: 'none',
          // Freeze screen when not focused to prevent ScreenStack crashes on Samsung devices
          freezeOnBlur: true,
        }}
      />
      <Stack.Screen
        name={COMMON_ROUTES.EVENT_DETAILS}
        component={EventDetailsScreen}
        options={{
          animation: 'none',
          freezeOnBlur: true,
        }}
      />
      <Stack.Screen
        name={RESERVATION_ROUTES.RESERVATION}
        component={ReservationScreen}
        options={{
          animation: 'none',
          gestureEnabled: false,
          freezeOnBlur: true,
        }}
      />
      <Stack.Screen
        name={RESERVATION_ROUTES.SMART_CHECKOUT}
        component={SmartCheckoutScreen}
        options={{
          animation: 'none',
        }}
      />
      <Stack.Screen
        name={COMMON_ROUTES.ORDER_DETAILS}
        component={OrderDetailsScreen}
        options={{
          animation: 'none',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name={SHARE_ROUTES.SHARED_ORDER}
        component={SharedOrderScreen}
        options={{ animation: 'none', headerShown: false }}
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
