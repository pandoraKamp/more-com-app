//Libraries
import React from 'react';
import { AuthenticatedNavigator } from '@navigation/MainNavigator';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

//store
import { useAuthStore } from '@store';
// screens
import { Profile } from '@screens/Profile';
import MyProfile from '@screens/Profile/MyProfile';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  const { isAuthenticated } = useAuthStore();

  return (
    <AuthenticatedNavigator isAuthenticated={isAuthenticated}>
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="MyProfile" component={MyProfile} />
    </AuthenticatedNavigator>
  );
}
