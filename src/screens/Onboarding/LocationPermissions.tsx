import { useRef } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import { requestLocationPermission } from '../../helpers/permissions';
import { useUserStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import CountrySelect from './CountrySelect';

import { Theme } from '@theme';

const LocationPremissions = () => {
  const t = useT();
  const actionSheetRef = useRef<BottomSheetModalMethods>(null);
  const { setHasCompletedLocationStep } = useUserStore();
  const pressHandler = () => {
    setHasCompletedLocationStep(true);
  };

  return (
    <View style={styles.container}>
      <Spacer spacing={16} />
      <Text style={styles.title}>{t('Discover events around you')}</Text>
      <Spacer spacing={16} />
      <Text style={styles.subtitle}>{t('Set your location and start exploring content tailored to your region.')}</Text>
      <Spacer spacing={16} />
      <View style={styles.imageContainer}>
        <Image source={require('../../../assets/images/location_icon.png')} style={styles.image} />
        <Spacer spacing={24} />
        <PrimaryButton
          primaryLabel={t("Current location")}
          onPress={() => requestLocationPermission(pressHandler, () => actionSheetRef.current?.present())}
        />
      </View>
      <BottomSheetModal
        ref={actionSheetRef}
        enableDynamicSizing
        handleComponent={null}
      >
        <BottomSheetView style={{ paddingHorizontal: 16 }}>
          <Spacer spacing={16} />
          <CountrySelect
            onDismiss={() => actionSheetRef.current?.dismiss()}
            onConfirm={() => {
              actionSheetRef.current?.dismiss();
              setHasCompletedLocationStep(true);
            }}
          />
        </BottomSheetView>
      </BottomSheetModal>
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
