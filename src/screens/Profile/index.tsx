import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Theme } from '@theme';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useQuery } from '@tanstack/react-query';
import { User } from '@types';
import { fetchUser } from '@api';
import { useAuthStore } from '@store';

// components
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';
import Spacer from '@components/Spacer';
import Avatar from './components/Avatar';
import ProfileHeader from './ProfileHeader';

export function Profile() {
  const { data } = useQuery<User | undefined, Error>(['user'], fetchUser);

  return (
    <SafeAreaView style={{flex: 1}}>
      <View style={styles.container}>
        <ProfileHeader />
        <Avatar initials={`${data?.firstName[0]}${data?.lastName[0]}`} name={`${data?.firstName} ${data?.lastName}`} />
        <Spacer spacing={16} />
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
    paddingHorizontal: 16,
  },
});
