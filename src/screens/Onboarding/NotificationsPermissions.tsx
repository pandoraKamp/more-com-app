import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { requestNotificationPermission } from '../../helpers/permissions';
import { newGuid } from '../../helpers/newGuid';

import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { useNotificationsStore, useUserStore } from '@store';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const NotificationsPremissions = () => {
  const t = useT();
  const { setHasCompletedNotificationStep, setHasAcceptedNotifications } = useUserStore();
  const { setVisitorNotificationId, setFcmToken } = useNotificationsStore();
  const { bottom } = useSafeAreaInsets();
  
  const handleSkip = () => {
    setHasAcceptedNotifications(false);
    setHasCompletedNotificationStep(true);
    setVisitorNotificationId(newGuid());
  };

  const handleAcceptPermisssions = () => {
    setHasAcceptedNotifications(true);
    setHasCompletedNotificationStep(true);
    setVisitorNotificationId(newGuid());
  };

  const NOTIFICATION_ITEMS = [
    {
      image: require('../../../assets/images/all.png'),
      title: 'Important event updates',
      subtitle: 'Know right away if anything changes with your plans.',
    },
    {
      image: require('../../../assets/images/orders_3d.png'),
      title: 'Ticket availability',
      subtitle: 'Be the first to know when tickets go on sale or are back in stock.',
    },
    {
      image: require('../../../assets/images/event_reminders.png'),
      title: 'Event reminders',
      subtitle: 'Keep on track with helpful reminders for your events.',
    },
  ];

  const handleNotificationsPress = () => {
    requestNotificationPermission(true, handleAcceptPermisssions, handleSkip);
  };

  return (
    <View style={styles.container}>
      <Spacer spacing={16} />
      <Text style={[styles.header, { paddingLeft: 16 }]}>{t('Stay in the loop with notifications')}</Text>
      <Spacer spacing={16} />
      <Text style={[styles.subtitle, { paddingLeft: 16 }]}>
        {t('Turn on notifications and never miss what matters to you.')}
      </Text>
      <Spacer spacing={16} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Spacer spacing={16} horizontal />
        {NOTIFICATION_ITEMS.map((item, idx) => (
          <View key={idx} style={styles.tile}>
            <Image source={item.image} style={styles.image} />
            <Text style={styles.title}>{t(item.title)}</Text>
            <Text style={styles.caption}>{t(item.subtitle)}</Text>
          </View>
        ))}
        <Spacer spacing={16} horizontal />
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingBottom: bottom || 24 }}>
        <Spacer spacing={24} />
        <PrimaryButton primaryLabel={t('Allow notifications')} onPress={handleNotificationsPress} />
        <Spacer spacing={16} />
        <SecondaryButton label="Skip for now" onPress={handleSkip} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingTop: 16,
  },
  imageContainer: {
    alignItems: 'center',
  },
  image: {
    width: 64,
    height: 65,
  },
  header: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    lineHeight: 18,
  },
  title: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    lineHeight: 18,
  },
  subtitle: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: 15,
  },
  caption: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: 18,
    textAlign: 'center',
  },
  tile: {
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 16,
    paddingBottom: 24,
    shadowColor: Theme.colors.black,
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
    width: 260,
    alignItems: 'center',
    backgroundColor: Theme.colors.white,
    margin: 4,
  },
});
export default NotificationsPremissions;
