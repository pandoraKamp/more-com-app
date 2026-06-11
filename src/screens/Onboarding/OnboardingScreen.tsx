import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import LocationPremissions from './LocationPermissions';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

import { useUserStore } from '@store';

import NotificationsPremissions from './NotificationsPermissions';
import { ONBOARDING_ROUTES } from '../../constants/routes';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import Terms from './Terms';

const animation = require('../../../assets/animations/onboarding_gradient.json');

const OnboardingScreen = ({ navigation }) => {
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const lottieRef = useRef<LottieView>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const { top } = useSafeAreaInsets();
  const { hasAcceptedTerms, hasCompletedLocationStep, hasCompletedNotificationStep } = useUserStore();
  const isFocused = useIsFocused();
  const sheetShownRef = useRef(false);

  const FIRST_STEP = !hasAcceptedTerms;
  const SECOND_STEP = hasAcceptedTerms && !hasCompletedLocationStep;
  const THIRD_STEP = hasAcceptedTerms && hasCompletedLocationStep && !hasCompletedNotificationStep;

  // Hide ActionSheet when screen loses focus (user navigates away)
  useEffect(() => {
    if (!isFocused) {
      actionSheetRef.current?.hide();
    }
  }, [isFocused]);

  useEffect(() => {
    if (hasCompletedNotificationStep) {
      // Mark that we want to navigate once the sheet is fully closed
      actionSheetRef.current?.hide();
    }
  }, [hasCompletedNotificationStep, actionSheetRef]);

  // ActionSheet onClose will run after it's fully closed
  const handleActionSheetClose = () => {
    navigation.navigate(ONBOARDING_ROUTES.LOGIN_SCREEN);
  };

  useEffect(() => {
    const id = setTimeout(() => {
      Animated.timing(fade, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        lottieRef.current?.play();
        actionSheetRef?.current?.show();
        sheetShownRef.current = true;
      });
    }, 300);

    // Safety timeout: Force show ActionSheet after 2 seconds if it hasn't shown
    // This prevents users from being stuck on onboarding screen on devices where
    // Lottie animation or ActionSheet rendering fails (e.g., Redmi 12, Xiaomi devices)
    const safetyTimeout = setTimeout(() => {
      if (!sheetShownRef.current) {
        actionSheetRef?.current?.show();
        sheetShownRef.current = true;
      }
    }, 2000);

    return () => {
      clearTimeout(id);
      clearTimeout(safetyTimeout);
    };
  }, [fade]);

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: fade, width: '100%', height: '100%' }}>
        <LottieView ref={lottieRef} source={animation} autoPlay={false} loop style={styles.lottie} resizeMode="cover" />
      </Animated.View>
      {isFocused && (
        <View style={{ width: '100%', flex: 1 }}>
          <ActionSheet
            ref={actionSheetRef}
            gestureEnabled={false}
            closable={false}
            defaultOverlayOpacity={0}
            snapPoints={[100]}
            useBottomSafeAreaPadding={false}
            onClose={handleActionSheetClose}
          >
            {FIRST_STEP ? <Terms /> : null}
            {SECOND_STEP ? <LocationPremissions /> : null}
            {THIRD_STEP ? <NotificationsPremissions /> : null}
            <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
          </ActionSheet>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.purple[500],
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
});

export default OnboardingScreen;
