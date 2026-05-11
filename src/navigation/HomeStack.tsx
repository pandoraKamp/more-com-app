import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../screens/Home/HomeScreen';
import EventDetailsScreen from '../screens/Home/EventDetailsScreen';
import ReservationScreen from '@screens/Reservation/ReservationScreen';
import SmartCheckoutScreen from '@screens/SmartCheckout/SmartCheckoutScreen';
import OrderDetailsScreen from '@screens/OrderDetails/OrderDetailsScreen';
import Notifications from '@screens/Profile/Settings/NotificationsScreen';
import NotificationDetailsScreen from '@screens/Profile/Settings/NotificationDetailsScreen';

import { PROFILE_ROUTES, RESERVATION_ROUTES } from '../constants/routes';

const Stack = createNativeStackNavigator();

const HomeStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} options={{ animation: 'none' }} />
      <Stack.Screen name="EventDetails" component={EventDetailsScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={RESERVATION_ROUTES.RESERVATION} component={ReservationScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={RESERVATION_ROUTES.SMART_CHECKOUT} component={SmartCheckoutScreen} options={{ animation: 'none' }} />
      <Stack.Screen name="OrderDetailsScreen" component={OrderDetailsScreen} options={{ animation: 'none' }} />
      <Stack.Screen name={PROFILE_ROUTES.NOTIFICATIONS} component={Notifications} options={{ animation: 'none' }} />
      <Stack.Screen name={PROFILE_ROUTES.NOTIFICATION_DETAILS} component={NotificationDetailsScreen} options={{ animation: 'none' }} />
    </Stack.Navigator>
  );
};

export default HomeStack;