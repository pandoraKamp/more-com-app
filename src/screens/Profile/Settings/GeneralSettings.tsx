import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';

import Header from '../Header';
import ProfileButton from '../ProfileButton';
import Spacer from '@components/Spacer';
import Container from '@components/Container';

import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../../constants/routes';
import Intercom from '@intercom/intercom-react-native';

const GeneralSettings = () => {
  const navigation = useNavigation();
  const t = useT();

  const onSupport = () => {
    navigation.navigate(PROFILE_ROUTES.HELP_CENTER);
  };

  const onLaguagePress = () => {
    navigation.navigate(PROFILE_ROUTES.SELECT_LANGUAGE);
  };

  const onCountryPress = () => {
    navigation.navigate(PROFILE_ROUTES.SELECT_COUNTRY);
  };

  const onNotificationsPress = () => {
    navigation.navigate(PROFILE_ROUTES.NOTIFICATION_SETTINGS);
  };

  const onContactUsPress = () => {
    Intercom.present();
  };

  const onTermsPress = () => {
    navigation.navigate(PROFILE_ROUTES.TERMS);
  };

  const onPrivacyPress = () => {
    navigation.navigate(PROFILE_ROUTES.PRIVACY_NOTICE);
  };

  return (
    <Container>
      <Header title={t('App information')} canGoBack={true} />
      <Text style={styles.sectionTitle}>{t('App Settings')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={t('Language')} onPress={onLaguagePress} />
        <Spacer spacing={24} />
        <ProfileButton title={t('Choose country')} onPress={onCountryPress} />
        <Spacer spacing={24} />
        <ProfileButton title={t('Notification Settings')} onPress={onNotificationsPress} />
      </View>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>{t('Help')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={t('Contact us')} onPress={onContactUsPress} />
        <Spacer spacing={24} />
        <ProfileButton title={t('FAQs')} onPress={onSupport} />
      </View>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>{t('Legal')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={t('Terms of use')} onPress={onTermsPress} />
        <Spacer spacing={24} />
        <ProfileButton title={t('Privacy Settings')} onPress={onPrivacyPress} />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionTitle: {
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  subContainer: { backgroundColor: Theme.colors.white, padding: 16, borderRadius: 8 },
});

export default GeneralSettings;
