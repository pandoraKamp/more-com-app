import React, { useMemo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { IconButton } from '@components/buttons';
import { useNavigation } from '@react-navigation/native';

import { useAuthStore, useNotificationsStore } from '@store';

import Spacer from '../../components/Spacer';

import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../constants/routes';

export default function ProfileHeader() {
  const navigation = useNavigation();
  const { unreadNotifications } = useNotificationsStore();
  const { tokens } = useAuthStore();

  const navigateToGeneralSettings = () => navigation.navigate(PROFILE_ROUTES.GENERAL_SETTINGS);
  const navigateToNotifications = () => navigation.navigate(PROFILE_ROUTES.NOTIFICATIONS);

  const isUserLoggedIn = useMemo(() => !!tokens?.accessToken, [tokens]);

  return (
    <View style={styles.iconButtonsContainer}>
      <IconButton
        name="profile-gear"
        size={32}
        color={isUserLoggedIn ? Theme.colors.purple[500] : Theme.colors.white}
        onPress={navigateToGeneralSettings}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      />
      <Spacer spacing={8} horizontal />
      {unreadNotifications > 0 ? (
        <View style={[styles.badge, { backgroundColor: Theme.colors.purple[500] }]}>
          <Text style={styles.badgeText}>{unreadNotifications}</Text>
        </View>
      ) : null}
      <IconButton
        name="profile-notification-bell"
        size={32}
        color={isUserLoggedIn ? Theme.colors.purple[500] : Theme.colors.white}
        onPress={navigateToNotifications}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      />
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
  badge: {
    position: 'absolute',
    top: 24,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    borderWidth: 0.5,
    borderColor: Theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  badgeText: {
    color: Theme.colors.white,
    fontSize: 9,
    includeFontPadding: false,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: Platform.OS === 'android' ? 13 : 11,
    width: 12,
  },
});
