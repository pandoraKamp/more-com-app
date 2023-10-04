import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Theme } from '@theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import HeaderButtons from './HeaderButtons';
import Header from './components/Header';
import Avatar from './components/Avatar';

// screens
import MyProfile from './MyProfile';
import { NavigationContainer } from '@react-navigation/native';
import MainNavigator from '@navigation/MainNavigator';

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
  return (
    <SafeAreaView style={styles.container}>
      <Header left={<View />} right={<HeaderButtons />} />
      <Avatar initials="BK" name="Barbie Ken" />
      <View style={styles.buttonsContainer}>
        <ProfileButtons />
        <SignOutButton />
      </View>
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
