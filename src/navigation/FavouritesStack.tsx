//Libraries
import React from 'react';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import FavouritesScreen from '@screens/Favourites/FavouritesScreen';
import EventDetailsScreen from '@screens/Home/EventDetailsScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';

//store
import { useAuthStore } from '@store';

//constants
import { RESERVATION_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

export default function FavouritesStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated} tabName="Favourites">
      <Stack.Screen
        name="Favourites"
        component={FavouritesScreen}
        options={{
          animation: 'none',
        }}
      />
      <Stack.Screen name="EventDetails" component={EventDetailsScreen} options={{ animation: 'none' }} />
      <Stack.Screen
        name={RESERVATION_ROUTES.RESERVATION}
        component={ReservationScreen}
        options={{ animation: 'none' }}
      />
      <Stack.Screen
        name={RESERVATION_ROUTES.SMART_CHECKOUT}
        component={SmartCheckoutScreen}
        options={{ animation: 'none' }}
      />{' '}
      <Stack.Screen name="OrderDetailsScreen" component={OrderDetailsScreen} options={{ animation: 'none' }} />
    </AuthenticatedNavigator>
  );
}
