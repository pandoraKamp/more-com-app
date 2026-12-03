//Libraries
import React from 'react';
import { StyleSheet } from 'react-native';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

//store
import { useAuthStore } from '@store';

// screens
import OrderHistory from '@screens/Orders/OrderHistory';
import EventDetailsScreen, { getEventDetailsId } from '@screens/Details/EventDetailsScreen';
import EventMediaScreen from '@screens/Details/components/EventMediaScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';
import EventDatesScreen from '@screens/NativeBooking/EventDatesScreen';
import EventDatesVenueScreen from '@screens/NativeBooking/EventDatesVenueScreen';
import EventDatesCitiesScreen from '@screens/NativeBooking/EventDatesCitiesScreen';
import EventDatesLocationSearchScreen from '@screens/NativeBooking/EventDatesLocationSearchScreen';
import EventDatesFilterScreen from '@screens/NativeBooking/EventDatesFilterScreen';
import SectionPickerScreen from '@screens/NativeBooking/SectionPickerScreen';
import TwoLevelSeatScreen from '@screens/NativeBooking/TwoLevelSeatScreen';
import QueueScreen from '@screens/NativeBooking/QueueScreen';

//theme
import { Theme } from '@theme';
import { RESERVATION_ROUTES, ORDERS_ROUTES, COMMON_ROUTES, NATIVE_BOOKING_ROUTES } from '../constants/routes';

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
        getId={getEventDetailsId}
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
      <Stack.Screen name={COMMON_ROUTES.EVENT_MEDIA} component={EventMediaScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES} component={EventDatesScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.SECTION_PICKER} component={SectionPickerScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.TWO_LEVEL_SEAT} component={TwoLevelSeatScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.QUEUE} component={QueueScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_VENUES} component={EventDatesVenueScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_CITIES} component={EventDatesCitiesScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_LOCATION_SEARCH} component={EventDatesLocationSearchScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={NATIVE_BOOKING_ROUTES.EVENT_DATES_FILTER} component={EventDatesFilterScreen} options={{ animation: 'none' }} />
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
