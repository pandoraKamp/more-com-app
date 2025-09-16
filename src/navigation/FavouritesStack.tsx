//Libraries
import React from 'react';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import FavouritesScreen from '@screens/Favorites/FavoritesScreen';

//store
import { useAuthStore } from '@store';
import EventDetailsScreen from '@screens/Home/EventDetailsScreen';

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
    </AuthenticatedNavigator>
  );
}
