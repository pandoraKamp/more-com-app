import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Header from '../Header';
import Container from '@components/Container';
import CustomSwitch from '@components/switch/CustomSwitch';

import { Theme } from '@theme';
import { useUserStore } from '@store';

const NotificationSettings = () => {
  const t = useT();
  const { hasAcceptedNotifications } = useUserStore();
  const [isOn, setIsOn] = useState(hasAcceptedNotifications);
  const onToggle = () => {
    setIsOn(!isOn);
  };
  return (
    <Container>
      <Header title={t('Notification Settings')} canGoBack={true} />
      <View style={styles.subContainer}>
        <Text style={styles.sectionTitle}>{t('Allow Notifications')}</Text>
        <CustomSwitch isOn={isOn} onToggle={onToggle} />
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
