import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Theme } from '../../theme';
import ProfileAvatar from './ProfileAvatar';
import ProfileButtons from './ProfileButtons';
import SignOutButton from './SignOutButton';

export default function Profile() {
  return (
    <View style={styles.container}>
      <ProfileAvatar />
      <View style={styles.buttonsContainer}>
        <ProfileButtons />
        <SignOutButton />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.grey[300],
    padding: '5%',
  },
  buttonsContainer: {
    height: '60%',
  },
});
