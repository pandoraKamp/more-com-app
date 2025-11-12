import React, { useEffect, useMemo, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';
import { getVersion } from 'react-native-device-info';
import Intercom from '@intercom/intercom-react-native';
import Config from 'react-native-config';

import { useUserStore } from '@store';
import { getCountries } from '../../../constants/home';

import ProfileButton from '../ProfileButton';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { PROFILE_ROUTES } from '../../../constants/routes';
import { Country } from '@types';

const GeneralSettings = () => {
  const navigation = useNavigation();
  const t = useT();
  const { selectedLanguage, selectedCountry } = useUserStore();
  const countries = useMemo(() => getCountries(t), [t]);
  const [localizedCountry, setLocalizedCountry] = useState<Country>(() => {
    return countries.find((c) => c.countryCode === selectedCountry?.toUpperCase());
  });

  // Update localized country when language changes
  useEffect(() => {
    const updatedCountry = countries.find((c) => c.countryCode === selectedCountry?.toUpperCase());
    if (updatedCountry) {
      setLocalizedCountry(updatedCountry);
    }
  }, [countries, selectedCountry]);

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

  const onPrivacyPress = () => {
    Linking.openURL(`${Config.BASE_URL_HOME}/gr-${selectedLanguage?.code}/security-and-data-protection-policy/`);
  };

  const onTermsPress = () => {
    Linking.openURL(`${Config.BASE_URL_HOME}/gr-${selectedLanguage?.code}/terms`);
  };

  return (
    <>
      <Text style={styles.sectionTitle}>{t('App Settings')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton
          title={t('Language')}
          onPress={onLaguagePress}
          value={selectedLanguage?.localized_name}
          leftIconProps={{
            name: 'language',
            color: Theme.colors.darkBlue[900],
            size: 24,
          }}
        />
        <Spacer spacing={24} />
        <ProfileButton
          title={t('Choose country')}
          onPress={onCountryPress}
          value={t(localizedCountry?.name)}
          leftIconProps={{
            name: 'country',
            color: Theme.colors.darkBlue[900],
            size: 24,
          }}
        />
        <Spacer spacing={24} />
        <ProfileButton
          title={t('Notification Settings')}
          onPress={onNotificationsPress}
          leftIconProps={{
            name: 'notifications',
            color: Theme.colors.darkBlue[900],
            size: 24,
          }}
        />
      </View>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>{t('Help')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton
          title={t('Contact us')}
          onPress={onContactUsPress}
          leftIconProps={{
            name: 'support',
            color: Theme.colors.darkBlue[900],
            size: 24,
          }}
        />
        <Spacer spacing={24} />
        <ProfileButton
          title={t('FAQs')}
          onPress={onSupport}
          leftIconProps={{
            name: 'faqs',
            color: Theme.colors.darkBlue[900],
            size: 24,
          }}
        />
      </View>
      <Spacer spacing={24} />
      <Text style={styles.sectionTitle}>{t('Legal')}</Text>
      <Spacer spacing={8} />
      <View style={styles.subContainer}>
        <ProfileButton
          title={t('Terms of use')}
          onPress={onTermsPress}
          leftIconProps={{
            name: 'terms',
            color: Theme.colors.darkBlue[900],
            size: 24,
          }}
        />
        <Spacer spacing={24} />
        <ProfileButton
          title={t('Privacy Policy')}
          onPress={onPrivacyPress}
          leftIconProps={{
            name: 'privacy',
            color: Theme.colors.darkBlue[900],
            size: 24,
          }}
        />
      </View>
      <Spacer spacing={16} />
      <Text style={styles.caption}>
        {t('Mobile app version')}
        {` ${getVersion()}`}
      </Text>
      <Text style={styles.caption}>{t('Copyright: © 2025 more.com')}</Text>
    </>
  );
};

const styles = StyleSheet.create({
  sectionTitle: {
    lineHeight: 24,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  subContainer: {
    backgroundColor: Theme.colors.white,
    paddingLeft: 12,
    paddingRight: 8,
    paddingVertical: 16,
    borderRadius: 8,
  },
  caption: {
    lineHeight: 18,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.grey[900],
  },
});

export default GeneralSettings;
