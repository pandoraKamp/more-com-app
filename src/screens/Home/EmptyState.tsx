import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import CountrySelect from './CountrySelect';

const animation = require('../../../assets/animations/onboarding_gradient.json');

const EmptyState = ({ selectedCountry }: { selectedCountry: string }) => {
  const lottieRef = useRef<LottieView>(null);
  const sheetRef = useRef<BottomSheetRef>(null);
  const [mode, setMode] = useState<'main' | 'country'>('main');

  const t = useT();

  useEffect(() => {
    sheetRef.current?.show();
  }, []);

  const closeCountryModal = () => {
    setMode('main');
  };

  const openCountryModal = () => {
    setMode('country');
  };

  return (
    <View style={styles.container}>
      <LottieView
        ref={lottieRef}
        source={animation}
        autoPlay={false}
        loop
        style={[StyleSheet.absoluteFillObject, { transform: [{ scale: 1.2 }] }]}
      />
      <BottomSheet
        ref={sheetRef}
        gestureEnabled={false}
        closable={false}
        closeOnTouchBackdrop={false}
      >
        {mode === 'main' ? (
          <View style={styles.content}>
            <Spacer spacing={16} />
            <Text style={styles.title}>{t('Events coming soon!')}</Text>
            <Spacer spacing={16} />
            <Text style={styles.subtitle}>
              {t('There are no events in {country} at the moment.', { country: selectedCountry })}
            </Text>
            <Spacer spacing={16} />
            <View style={styles.imageContainer}>
              <Image source={require('../../../assets/images/location_icon.png')} style={styles.image} />
              <Spacer spacing={24} />
              <PrimaryButton primaryLabel="Choose country" onPress={openCountryModal} />
            </View>
          </View>
        ) : (
          <CountrySelect onDismiss={closeCountryModal} />
        )}
      </BottomSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    paddingHorizontal: 16,
  },
  imageContainer: {
    alignItems: 'center',
  },
  image: {
    width: 84,
    height: 84,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default EmptyState;
