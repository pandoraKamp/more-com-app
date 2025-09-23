import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import { Dimensions, Image, Platform, StyleSheet, Text, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import CountrySelect from './CountrySelect';

const animation = require('../../../assets/animations/onboarding.json');

const EmptyState = ({ selectedCountry }: { selectedCountry: string }) => {
  const lottieRef = useRef<LottieView>(null);
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const countryRef = useRef<ActionSheetRef>(null);
  const { width, height } = Dimensions.get('window');
  const [mode, setMode] = useState<'main' | 'country'>('main');

  const t = useT();

  useEffect(() => {
    actionSheetRef.current?.show();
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
        style={[StyleSheet.absoluteFillObject, Platform.OS === 'android' ? { transform: [{ scale: 1.08 }] } : null]}
      />
      <View style={{ width: '100%' }}>
        <ActionSheet ref={actionSheetRef} gestureEnabled={false} defaultOverlayOpacity={0}>
          {mode === 'main' ? (
            <View style={styles.actionSheet}>
              <Spacer spacing={16} />
              <Text style={styles.title}>{t('Events coming soon!')}</Text>
              <Spacer spacing={16} />
              <Text style={styles.subtitle}>
                {t(
                  `There are no events in ${selectedCountry} at the moment! Switch countries to discover what's happening elsewhere.`,
                )}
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
        </ActionSheet>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionSheet: {
    backgroundColor: Theme.colors.white,
    padding: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  imageContainer: {
    alignItems: 'center',
  },
  image: {
    width: 84,
    height: 84,
  },
  content: {
    justifyContent: 'center',
    alignItems: 'center',
    borderColor: Theme.colors.grey[1000],
    borderWidth: 1,
    height: 253,
    width: 358,
    borderRadius: 16,
    padding: 19,
  },
  textContainer: {
    width: 258,
    height: 120,
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default EmptyState;
