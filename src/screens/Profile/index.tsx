import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Theme } from '@theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

// components
import ProfileAvatar from './ProfileAvatar';
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import ProfileHeader from './ProfileHeader';

// screens
import MyProfile from './MyProfile';
import Header from './components/Header';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  return (
    <Stack.Navigator initialRouteName="Home" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Home" component={Profile} />
      <Stack.Screen name="MyProfile" component={MyProfile} />
    </Stack.Navigator>
  );
}

function Profile() {
  return (
    <SafeAreaView style={styles.container}>
      <Header right={<ProfileHeader />} />
      <ProfileAvatar />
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
