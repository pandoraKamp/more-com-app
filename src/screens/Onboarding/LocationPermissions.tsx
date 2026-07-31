import { useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { check, PERMISSIONS, RESULTS } from 'react-native-permissions';

import { requestLocationPermission } from '../../helpers/permissions';
import { useUserStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import CountrySelect from './CountrySelect';

import { Theme } from '@theme';

const LocationPremissions = () => {
  const t = useT();
  const { setHasCompletedLocationStep } = useUserStore();
  const [hasLocationPermission, setHasLocationPermission] = useState(true);

  const checkPermission = async () => {
    const permission =
      Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
    await check(permission).then((value) => {
      const granted = value === RESULTS.GRANTED;
      setHasLocationPermission(granted);
      if (granted) setHasCompletedLocationStep(true);
    });
  };

  return (
    <View style={styles.container}>
      {hasLocationPermission ? (
        <>
          <Spacer spacing={16} />
          <Text style={styles.title}>{t('Discover events around you')}</Text>
          <Spacer spacing={16} />
          <Text style={styles.subtitle}>
            {t('Set your location and start exploring content tailored to your region.')}
          </Text>
          <Spacer spacing={16} />
          <View style={styles.imageContainer}>
            <Image source={require('../../../assets/images/location_icon.png')} style={styles.image} />
            <Spacer spacing={24} />
            <PrimaryButton
              primaryLabel={t('Current location')}
              onPress={() => requestLocationPermission(checkPermission, checkPermission)}
            />
          </View>
        </>
      ) : (
        <>
          <Spacer spacing={16} />
          <CountrySelect
            onConfirm={() => {
              setHasCompletedLocationStep(true);
            }}
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  imageContainer: {
    alignItems: 'center',
  },
  image: {
    width: 84,
    height: 84,
  },
  title: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
    lineHeight: 18,
  },
  subtitle: {
    color: Theme.colors.darkBlue[500],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: 18,
  },
});
export default LocationPremissions;
