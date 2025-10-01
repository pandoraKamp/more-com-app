import { useRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';

import { requestLocationPermission } from '../../helpers/permissions';
import { useUserStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';
import CountrySelect from './CountrySelect';

import { Theme } from '@theme';

const LocationPremissions = () => {
  const t = useT();
  const actionSheetRef = useRef<ActionSheetRef>(null);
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
        <SecondaryButton label={t('Search for a location')} onPress={() => actionSheetRef.current?.show()} outline />
      </View>
      <ActionSheet
        ref={actionSheetRef}
        onClose={() => actionSheetRef.current?.hide()}
        gestureEnabled
        indicatorStyle={styles.indicator}
      >
        <View style={{ paddingHorizontal: 16 }}>
          <CountrySelect
            onDismiss={() => actionSheetRef.current?.hide()}
            onConfirm={() => {
              actionSheetRef.current?.hide();
              setHasCompletedLocationStep(true);
            }}
          />
        </View>
      </ActionSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
  },
  indicator: {
    marginTop: 16,
    width: 48,
    height: 4,
    backgroundColor: Theme.colors.darkBlue[200],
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
