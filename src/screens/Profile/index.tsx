import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Theme } from '@theme';
import ProfileAvatar from './ProfileAvatar';
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import ProfileHeader from './ProfileHeader';

import { createNativeStackNavigator } from '@react-navigation/native-stack';

const Stack = createNativeStackNavigator();

export default function ProfileStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen name="Home" component={Profile} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}

function Profile() {
  return (
    <SafeAreaView style={styles.container}>
      <ProfileHeader />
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
