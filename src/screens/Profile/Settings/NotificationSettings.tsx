import React, { useCallback } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation } from '@tanstack/react-query';
import { checkNotifications } from 'react-native-permissions';
import messaging from '@react-native-firebase/messaging';
import { useFocusEffect } from '@react-navigation/native';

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

  useFocusEffect(
    useCallback(() => {
      // Check initial notification status
      const checkInitialStatus = async () => {
        const { status } = await checkNotifications();
        if (status === 'granted' && !fcmToken) {
          // User returned from settings!
          // Set up their fcm token
          const token = await messaging().getToken();
          setFcmToken(token);
          setHasAcceptedNotifications(true);
          return;
        }
        if (hasAcceptedNotifications && (status === 'denied' || status === 'blocked')) {
          // User returned from settings!
          // Delete their fcm token
          setHasAcceptedNotifications(false);
          deleteNotificationToken({ userId: notificationId, fcmToken: fcmToken });
          return;
        }
      };

      checkInitialStatus();

      const subscription = AppState.addEventListener('change', async (nextAppState) => {
        // Check if permissions were enabled
        checkInitialStatus();
      });

      return () => {
        subscription.remove();
      };
    }, [hasAcceptedNotifications]),
  );

  const onToggle = async () => {
    if (!hasAcceptedNotifications) {
      setHasAcceptedNotifications(true);
      requestNotificationPermission(true);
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
