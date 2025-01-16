import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Theme } from '@theme';
import ProfileAvatar from './ProfileAvatar';
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import ProfileHeader from './ProfileHeader';
import Spacer from '@components/Spacer';

export default function Profile() {
  return (
    <SafeAreaView style={styles.container}>
      <ProfileHeader />
      <ProfileAvatar />
      <Spacer spacing={16}/>
      <ProfileButtons />
      <SignOutButton />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    paddingHorizontal: 16,
  },
});
