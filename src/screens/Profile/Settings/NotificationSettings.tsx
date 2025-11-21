import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation } from '@tanstack/react-query';

import { useNotificationsStore, useUserStore } from '@store';
import { deleteFcmToken } from '@api';
import { requestNotificationPermission } from '../../../helpers/permissions';

import Header from '../Header';
import Container from '@components/Container';
import CustomSwitch from '@components/switch/CustomSwitch';

import { Theme } from '@theme';

const NotificationSettings = () => {
  const t = useT();
  const { notificationId, fcmToken, setFcmToken } = useNotificationsStore();
  const { hasAcceptedNotifications, setHasAcceptedNotifications } = useUserStore();
  const { mutate: deleteNotificationToken } = useMutation({
    mutationFn: deleteFcmToken,
    onSuccess: (result: any) => {
      setFcmToken(null);
    },
    onError: () => {},
  });

  const onToggle = async () => {
    if (!hasAcceptedNotifications) {
      console.log('Toggle ON - requesting permission with callbacks');
      requestNotificationPermission(
        true,
        () => {
          console.log('onPermissionsGranted callback called');
          setHasAcceptedNotifications(true);
        },
        () => {
          console.log('onDeny callback called');
          setHasAcceptedNotifications(false);
        },
        () => {
          console.log('onSettingsPress callback called - setting to true');
          setHasAcceptedNotifications(true);
        },
      );
    } else {
      setHasAcceptedNotifications(false);
      deleteNotificationToken({ userId: notificationId, fcmToken: fcmToken });
    }
  };

  return (
    <Container>
      <Header title={t('Notification Settings')} canGoBack={true} />
      <View style={styles.subContainer}>
        <Text style={styles.sectionTitle}>{t('Allow Notifications')}</Text>
        <CustomSwitch isOn={hasAcceptedNotifications} onToggle={onToggle} />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionTitle: {
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  subContainer: {
    backgroundColor: Theme.colors.white,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});

export default NotificationSettings;
