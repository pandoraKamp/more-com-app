import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import HomeScreen from '../screens/Home/HomeScreen';
import EventDetailsScreen from '../screens/Home/EventDetailsScreen';

const Stack = createNativeStackNavigator();

const HomeStack = () => {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={HomeScreen} options={{ animation: 'none' }} />
      <Stack.Screen name="EventDetails" component={EventDetailsScreen} options={{ animation: 'none' }} />
    </Stack.Navigator>
  );
};

export default HomeStack;