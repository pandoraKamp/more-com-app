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

const GeneralSettings = () => {
  const navigation = useNavigation();
  const t = useT();

  return (
    <Container>
      <Header title={t('App information')} canGoBack={true} />
      <Text style={styles.sectionTitle}>{t('App Settings')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={t('Language')} onPress={() => navigation.navigate(PROFILE_ROUTES.SELECT_LANGUAGE)} />
        <Spacer spacing={24} />
        <ProfileButton
          title={t('Notification Settings')}
          onPress={() => navigation.navigate(PROFILE_ROUTES.NOTIFICATION_SETTINGS)}
        />
      </View>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>{t('Legal')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton title={t('Terms of use')} onPress={() => navigation.navigate(PROFILE_ROUTES.TERMS)} />
        <Spacer spacing={24} />
        <ProfileButton
          title={t('Privacy Settings')}
          onPress={() => navigation.navigate(PROFILE_ROUTES.PRIVACY_NOTICE)}
        />
      </View>
    </Container>
  );
};

const styles = StyleSheet.create({
  sectionTitle: {
    fontFamily: 'AvertaPE-Regular',
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.caption,
    fontWeight: '400',
    color: Theme.colors.darkBlue[900],
  },
  subContainer: { backgroundColor: Theme.colors.white, padding: 16, borderRadius: 8 },
});

export default GeneralSettings;
