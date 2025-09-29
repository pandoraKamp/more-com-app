import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import SkeletonContent from 'react-native-skeleton-content-nonexpo'; 

import { Theme } from '@theme';
import { useUserStore } from '@store';

import ProfileButton from './ProfileButton';
import Spacer from '@components/Spacer';

import { PROFILE_ROUTES } from '../../constants/routes';

type ProfileButtonsProps = {
  isLoading: boolean;
};

export default function ProfileButtons(props: ProfileButtonsProps) {
  const t = useT();
  const { isLoading } = props;
  const { user } = useUserStore();
  const navigation = useNavigation<{ navigate: (screen: string) => void }>();
  const { width } = useWindowDimensions();
  const onSupport = () => {
    navigation.navigate(PROFILE_ROUTES.HELP_CENTER);
  };

  return isLoading || !user ? (
    <SkeletonContent
      containerStyle={styles.container}
      isLoading={true}
      useNativeDriver={true}
      boneColor={Theme.colors.grey[600]}
      layout={[
        { key: 'my_account', width: width - 64, height: 24 },
        { key: 'spacer', width: 0, height: 20 },
        { key: 'account_settings', width: width - 64, height: 24 },
        { key: 'spacer_2', width: 0, height: 24 },
        { key: 'ticket_holders', width: width - 64, height: 24 },
        { key: 'spacer_3', width: 0, height: 24 },
        { key: 'shipping_addresses', width: width - 64, height: 24 },
        { key: 'spacer_4', width: 0, height: 24 },
        { key: 'support', width: width - 64, height: 24 },
      ]}
    />
  ) : (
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
      {/* <ProfileButton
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
      <Spacer spacing={24} /> */}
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
