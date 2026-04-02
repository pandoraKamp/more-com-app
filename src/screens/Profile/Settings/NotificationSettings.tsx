import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { useMutation } from '@tanstack/react-query';
import { useFocusEffect } from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import { useNotificationsStore, useUserStore } from '@store';
import { deleteFcmToken, getPreferences, updatePreferences } from '@api';
import { requestNotificationPermission } from '../../../helpers/permissions';

import Header from '../Header';
import Container from '@components/Container';
import CustomSwitch from '@components/switch/CustomSwitch';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { GetPreferencesResponse } from '../../../api/notifications';
import { HomeToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const Setting = ({
  switchLabel,
  subtitle,
  isEnabled,
  isDisabled,
  onToggle,
}: {
  switchLabel: string;
  subtitle: string;
  isEnabled: boolean;
  isDisabled?: boolean;
  onToggle: () => void;
}) => (
  <>
    <View style={styles.subContainer}>
      <Text style={styles.sectionTitle}>{switchLabel}</Text>
      <CustomSwitch isOn={isEnabled} onToggle={onToggle} isDisabled={isDisabled} />
    </View>
    <Spacer spacing={8} />
    <Text style={styles.subtitle}>{subtitle}</Text>
  </>
);

const NotificationSettings = () => {
  const t = useT();
  const {
    notificationId,
    fcmToken,
    forYouEnabled,
    setForYouEnabled,
    setPromotionEnabled,
    promotionEnabled,
    setFcmToken,
    preferences,
    setPreferences,
    updatePreferencePush,
  } = useNotificationsStore();
  const [ForYouEnabled, setForYou] = React.useState(forYouEnabled);
  const [PromotionEnabled, setPromotion] = React.useState(promotionEnabled);
  const { hasAcceptedNotifications, setHasAcceptedNotifications } = useUserStore();
  const { mutate: deleteNotificationToken } = useMutation({
    mutationFn: deleteFcmToken,
    onSuccess: (result: any) => {
      setFcmToken(null);
    },
    onError: () => {},
  });
  const { mutate: fetchPreferences } = useMutation({
    mutationKey: ['notificationPreferences', notificationId],
    mutationFn: () => getPreferences({ userId: notificationId }),
    onSuccess: (result: GetPreferencesResponse | undefined) => {
      if (result?.preferences) {
        setPreferences(result.preferences);
        result.preferences.forEach((pref) => {
          if (pref.label === 'ForYou') {
            setForYouEnabled(pref.push);
            setForYou(pref.push);
          } else if (pref.label === 'Promotion') {
            setPromotionEnabled(pref.push);
            setPromotion(pref.push);
          }
        });
      }
    },
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
  const { mutate: updateNotificationPreferences } = useMutation({
    mutationFn: updatePreferences,
    onSuccess: () => {
      fetchPreferences();
    },
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  useFocusEffect(
    React.useCallback(() => {
      if (notificationId) {
        fetchPreferences();
      }
    }, [notificationId, fetchPreferences]),
  );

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

  const onToggleForYou = () => {
    const newValue = !ForYouEnabled;
    setForYou(newValue);
    setForYouEnabled(newValue);
    updatePreferencePush('ForYou', newValue);
    const updatedPreferences = preferences.map((pref) =>
      pref.label === 'ForYou' ? { ...pref, push: newValue } : pref,
    );
    updateNotificationPreferences({
      userId: notificationId,
      preferences: updatedPreferences,
    });
  };

  const onTogglePromotion = () => {
    const newValue = !PromotionEnabled;
    setPromotion(newValue);
    setPromotionEnabled(newValue);
    updatePreferencePush('Promotion', newValue);
    const updatedPreferences = preferences.map((pref) =>
      pref.label === 'Promotion' ? { ...pref, push: newValue } : pref,
    );
    updateNotificationPreferences({
      userId: notificationId,
      preferences: updatedPreferences,
    });
  };

  return (
    <Container>
      <Header title={t('Notification preferences')} canGoBack={true} />
      <Text style={styles.subtitle}>{t('Select the notifications you want to receive.')}</Text>
      <Spacer spacing={8} />
      <Setting
        switchLabel={t('Important updates')}
        subtitle={t(
          'Reminders, updates to the event schedule, ticket cancellations and all essential info before the show.',
        )}
        isEnabled={hasAcceptedNotifications}
        onToggle={onToggle}
        isDisabled={hasAcceptedNotifications}
      />
      {hasAcceptedNotifications ? (
        <>
          <Spacer spacing={24} />
          <Setting
            switchLabel={t('Everything that matters to you ')}
            subtitle={t('Show announcements, ticket drops, and must-see events picked for you.')}
            isEnabled={ForYouEnabled}
            onToggle={onToggleForYou}
          />
          <Spacer spacing={24} />
          <Setting
            switchLabel={t('Best offers and top picks')}
            subtitle={t('Early bird tickets, limited time offers, trending events, last tickets remaining')}
            isEnabled={PromotionEnabled}
            onToggle={onTogglePromotion}
          />
        </>
      ) : null}
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionTitle: {
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    lineHeight: 16,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  subContainer: {
    backgroundColor: Theme.colors.white,
    padding: 8,
    borderRadius: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});

export default NotificationSettings;
