//Libraries
import React from 'react';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import FavouritesScreen from '@screens/Favourites/FavouritesScreen';
import EventDetailsScreen, { getEventDetailsId } from '@screens/Details/EventDetailsScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';
import EventDatesScreen from '@screens/NativeBooking/EventDatesScreen';
import EventDatesVenueScreen from '@screens/NativeBooking/EventDatesVenueScreen';
import EventDatesCitiesScreen from '@screens/NativeBooking/EventDatesCitiesScreen';
import EventDatesLocationSearchScreen from '@screens/NativeBooking/EventDatesLocationSearchScreen';
import EventDatesFilterScreen from '@screens/NativeBooking/EventDatesFilterScreen';
import SectionPickerScreen from '@screens/NativeBooking/SectionPickerScreen';
import TwoLevelSeatScreen from '@screens/NativeBooking/TwoLevelSeatScreen';
import QueueScreen from '@screens/NativeBooking/QueueScreen';

//store
import { useAuthStore } from '@store';

//constants
import { RESERVATION_ROUTES, FAVOURITES_ROUTES, COMMON_ROUTES, SEARCH_ROUTES, NATIVE_BOOKING_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

export default function FavouritesStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated} tabName={FAVOURITES_ROUTES.FAVOURITES}>
      <Stack.Screen
        name={FAVOURITES_ROUTES.FAVOURITES}
        component={FavouritesScreen}
        options={{
          animation: 'none',
        }}
      />
      <Stack.Screen
        name={COMMON_ROUTES.EVENT_DETAILS}
        component={EventDetailsScreen}
        getId={getEventDetailsId}
        options={{ animation: 'none' }}
      />
      <Stack.Screen
        name={RESERVATION_ROUTES.RESERVATION}
        component={ReservationScreen}
        options={{ animation: 'none', gestureEnabled: false }}
      />
      <Stack.Screen
        name={RESERVATION_ROUTES.SMART_CHECKOUT}
        component={SmartCheckoutScreen}
        options={{ animation: 'none' }}
      />
      <Stack.Screen name={COMMON_ROUTES.ORDER_DETAILS} component={OrderDetailsScreen} options={{ animation: 'none' }} />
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
