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
        <PrimaryButton
          iconName={'geolocation'}
          iconSize={16}
          primaryLabel={t("Current location")}
          onPress={() => requestLocationPermission(pressHandler, () => actionSheetRef.current?.show())}
        />
        <Spacer spacing={16} />
        <SecondaryButton label={t('Skip for now')} onPress={pressHandler} />
      </View>
      <ActionSheet
        ref={actionSheetRef}
        onClose={() => actionSheetRef.current?.hide()}
        gestureEnabled={false}
        indicatorStyle={styles.indicator}
      >
        <View style={{ paddingHorizontal: 16 }}>
          <Spacer spacing={16} />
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
