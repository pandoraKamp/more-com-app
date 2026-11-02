import { useContext, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';
import LocationPremissions from './LocationPermissions';
import LottieView from 'lottie-react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

import { useUserStore } from '@store';
import { SplashContext } from '../../../InitializationWrapper';

import NotificationsPremissions from './NotificationsPermissions';
import { ONBOARDING_ROUTES } from '../../constants/routes';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import Terms from './Terms';
import SelectLanguage from './SelectLanguage';

const animation = require('../../../assets/animations/onboarding_gradient.json');

const OnboardingScreen = ({ navigation }) => {
  const sheetRef = useRef<BottomSheetModalMethods>(null);
  const lottieRef = useRef<LottieView>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const bottomInset = initialWindowMetrics?.insets.bottom ?? 0;
  const { hasSelectedLanguage, hasAcceptedTerms, hasCompletedLocationStep, hasCompletedNotificationStep } =
    useUserStore();

  const { isSplashDone } = useContext(SplashContext);

  const FIRST_STEP = !hasSelectedLanguage;
  const SECOND_STEP = hasSelectedLanguage && !hasAcceptedTerms;
  const THIRD_STEP = hasSelectedLanguage && hasAcceptedTerms && !hasCompletedLocationStep;
  const FOURTH_STEP = hasSelectedLanguage && hasAcceptedTerms && hasCompletedLocationStep;

  useEffect(() => {
    if (hasCompletedNotificationStep) {
      sheetRef.current?.dismiss();
    }
  }, [hasCompletedNotificationStep]);

  const handleSheetDismiss = () => {
    navigation.navigate(ONBOARDING_ROUTES.LOGIN_SCREEN);
  };

  useEffect(() => {
    if (!isSplashDone) return;
    Animated.timing(fade, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      lottieRef.current?.play();
      if (hasCompletedNotificationStep) {
        navigation.navigate(ONBOARDING_ROUTES.LOGIN_SCREEN);
      } else {
        sheetRef.current?.present();
      }
    });
  }, [isSplashDone, fade]);

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: fade, width: '100%', height: '100%' }}>
        <LottieView ref={lottieRef} source={animation} autoPlay={false} loop style={styles.lottie} resizeMode="cover" />
      </Animated.View>
      <BottomSheetModal
        ref={sheetRef}
        enableOverDrag={false}
        enableDynamicSizing
        enablePanDownToClose={false}
        backdropComponent={() => null}
        handleComponent={null}
        onDismiss={handleSheetDismiss}
      >
        <BottomSheetView>
          {FIRST_STEP ? <SelectLanguage /> : null}
          {SECOND_STEP ? <Terms /> : null}
          {THIRD_STEP ? <LocationPremissions /> : null}
          {FOURTH_STEP ? <NotificationsPremissions /> : null}
          <Spacer spacing={Platform.OS === 'ios' ? 48 : Math.max(32, bottomInset)} />
        </BottomSheetView>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.white,
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
});

export default OnboardingScreen;
