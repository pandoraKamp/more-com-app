import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';

import { Theme } from '@theme';

import ProfileButton from './ProfileButton';
import Spacer from '@components/Spacer';

import { PROFILE_ROUTES } from '../../constants/routes';

export default function ProfileButtons() {
  const t = useT();
  const navigation = useNavigation<{ navigate: (screen: string) => void }>();

  const onSupport = () => {
    navigation.navigate(PROFILE_ROUTES.HELP_CENTER);
  };

  return (
    <View style={styles.container}>
      <ProfileButton
        title={t('My account')}
        onPress={() => navigation.navigate(PROFILE_ROUTES.MY_PROFILE)}
        leftIconProps={{
          name: 'profile-profile',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.buttonContainer}
      />
      <Spacer spacing={24} />
      <ProfileButton
        title={t('Account Settings')}
        onPress={() => navigation.navigate(PROFILE_ROUTES.ACCOUNT_SETTINGS)}
        leftIconProps={{
          name: 'profile-account',
          color: Theme.colors.darkBlue[900],
          size: 24,
        }}
        style={styles.buttonContainer}
      />
      <Spacer spacing={24} />
      <ProfileButton
        title={t('Ticket holder profiles')}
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
        title={t('Shipping addresses')}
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
        title={t('Support')}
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
