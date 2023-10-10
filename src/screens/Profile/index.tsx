import React from 'react';
import { Button, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Theme } from '@theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { NavigationContainer } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { User } from '@types';
import { fetchUser } from '@api';
import { useAuthStore } from '@store';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import HeaderButtons from './HeaderButtons';
import Header from './components/Header';
import Avatar from './components/Avatar';
import MainNavigator from '@navigation/MainNavigator';

// screens
import MyProfile from './MyProfile';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="HomeTabs" component={MainNavigator} />
        <Stack.Screen name="MyProfile" component={MyProfile} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export function Profile() {
  const { isAuthenticated, login } = useAuthStore();
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);

  return (
    <SafeAreaView style={styles.container}>
      {isAuthenticated && data ? (
        <>
          <Header left={<View />} right={<HeaderButtons />} />
          <Avatar initials={`${data.firstName[0]}${data.lastName[0]}`} name={`${data.firstName} ${data.lastName}`} />
          <View style={styles.buttonsContainer}>
            <ProfileButtons />
            <SignOutButton />
          </View>
        </>
      ) : (
        <Button title="Login" onPress={() => login()} />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    padding: 16,
  },
  buttonsContainer: {
    marginTop: 40,
  },
});
