import { Image, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { requestLocationPermission } from '../../helpers/permissions';
import { useUserStore } from '@store';

const LocationPremissions = () => {
  const t = useT();
  const { setHasCompletedLocationStep } = useUserStore();

  const pressHandler = () => {
    setHasCompletedLocationStep(true);
  };

  return (
    <View style={styles.container}>
      <Spacer spacing={16} />
      <Text style={styles.title}>{t('Discover events around you')}</Text>
      <Spacer spacing={16} />
      <Text style={styles.subtitle}>{t('Set your location and start exploring.')}</Text>
      <Spacer spacing={16} />
      <View style={styles.imageContainer}>
        <Image source={require('../../../assets/images/location_icon.png')} style={styles.image} />
        <Spacer spacing={24} />
        <PrimaryButton primaryLabel="Current location" onPress={() => requestLocationPermission(pressHandler)} />
        <Spacer spacing={16} />
        <SecondaryButton label="Skip for now" onPress={pressHandler} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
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
    lineHeight: 18,
  },
});
export default LocationPremissions;
