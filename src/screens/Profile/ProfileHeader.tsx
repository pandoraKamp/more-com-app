import React, { useMemo } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { IconButton } from '@components/buttons';
import { useNavigation } from '@react-navigation/native';

import { useNotificationsStore, useUserStore } from '@store';

import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../constants/routes';

export default function ProfileHeader() {
  const navigation = useNavigation();
  const { unreadNotifications } = useNotificationsStore();
  const { fontScale } = useUserStore();
  const size = 13 * fontScale;
  const navigateToNotifications = () => navigation.navigate(PROFILE_ROUTES.NOTIFICATIONS);

  return (
    <View style={styles.iconButtonsContainer}>
      {unreadNotifications > 0 ? (
        <View
          style={[
            styles.badge,
            { backgroundColor: Theme.colors.purple[500], width: size, height: size, borderRadius: size / 2 },
          ]}
        >
          <Text style={styles.badgeText}>{unreadNotifications}</Text>
        </View>
      ) : null}
      <IconButton
        name="profile-notification-bell"
        size={32 * fontScale}
        color={Theme.colors.white}
        onPress={navigateToNotifications}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  iconButtonsContainer: {
    flexDirection: 'row',
    alignSelf: 'center',
    flexShrink: 0,
  },
  badge: {
    top: 0,
    right: 0,
    position: 'absolute',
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
