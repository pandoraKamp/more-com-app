import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton } from '@components/buttons';
import { Theme } from '@theme';

import Spacer from '../../components/Spacer';
import { useNavigation } from '@react-navigation/native';
import { PROFILE_ROUTES } from '../../constants/routes';

export default function ProfileHeader() {
  const navigation = useNavigation();

  const navigateToGeneralSettings = () => navigation.navigate(PROFILE_ROUTES.GENERAL_SETTINGS);
  
  return (
    <View style={styles.iconButtonsContainer}>
      <IconButton name="profile-gear" size={32} color={Theme.colors.purple[500]} onPress={navigateToGeneralSettings} />
      <Spacer spacing={16} horizontal />
      <IconButton name="profile-notification-bell" size={32} color={Theme.colors.purple[500]} />
    </View>
  );
}

const styles = StyleSheet.create({
  iconButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignSelf: 'flex-end',
    paddingVertical: 24,
  },
});
