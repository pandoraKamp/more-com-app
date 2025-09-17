import { StyleSheet, View } from 'react-native';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { useNotificationsStore } from '@store';
import { useMemo } from 'react';

const ProfileBottomNavigationButton = ({ color }: { color: string }) => {
  const { unreadNotifications } = useNotificationsStore();
  const hasUnreadNotifications = useMemo(() => unreadNotifications > 0, [unreadNotifications]);
  return (
    <>
      {hasUnreadNotifications ? <View style={styles.indicator} /> : null}
      <MoreIcons name="profile" size={15} color={color} />
    </>
  );
};

const styles = StyleSheet.create({
  indicator: {
    backgroundColor: Theme.colors.purple[500],
    height: 4,
    width: 4,
    borderRadius: 2,
    right: 29,
    position: 'absolute',
    bottom: 20,
  },
});

export default ProfileBottomNavigationButton;
