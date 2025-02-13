import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Intercom from '@intercom/intercom-react-native';

import { Theme } from '@theme';

import ProfileButton from './components/ProfileButton';
import Spacer from '@components/Spacer';

export default function ProfileButtons() {
  const navigation = useNavigation<{ navigate: (screen: string) => void }>();

  const onSupport = useCallback(async () => {
    try {
      await Intercom.displayMessenger();
    } catch (error) {
      console.log(error);
    }
  }, []);

  return (
    <View style={styles.container}>
      <ProfileButton
        title="My account"
        onPress={() => navigation.navigate('MyProfile')}
        leftIconProps={{
          name: 'profile-profile',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.buttonContainer}
      />
      <Spacer spacing={24} />
      <ProfileButton
        title="Account Settings"
        onPress={() => navigation.navigate('AccountSettings')}
        leftIconProps={{
          name: 'profile-account',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.buttonContainer}
      />
      <Spacer spacing={24} />
      <ProfileButton
        title="Ticket holder profiles"
        onPress={() => console.log('Ticket holder profiles')}
        leftIconProps={{
          name: 'profile-ticket',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.buttonContainer}
      />
      <Spacer spacing={24} />
      <ProfileButton
        title="Shipping addresses"
        onPress={() => console.log('Shipping addresses')}
        leftIconProps={{
          name: 'profile-shipping',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.buttonContainer}
      />
      <Spacer spacing={24} />
      <ProfileButton
        title="Support"
        onPress={onSupport}
        leftIconProps={{
          name: 'profile-support',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.buttonContainer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
