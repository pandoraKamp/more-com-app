import { useEffect, useRef } from 'react';
import { useT } from '@transifex/react';
import { Dimensions, InteractionManager, StyleSheet, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import LocationPremissions from './LocationPermissions';
import LottieView from 'lottie-react-native';

import { useAuthStore, useUserStore } from '@store';

import NotificationsPremissions from './NotificationsPermissions';
import SignIn from './SignIn';

import { Theme } from '@theme';


const OnboardingScreen = () => {
  const t = useT();
  const { tokens } = useAuthStore();
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const { width, height } = Dimensions.get('window');
  const {
    hasCompletedOnboarding,
    hasCompletedLocationStep,
    hasCompletedNotificationStep,
    hasCompletedSignInStep,
    hasCompletedBiometricsStep,
    hasCompletedQuickPinStep,
    setHasCompletedOnboarding,
  } = useUserStore();

  const FIRST_STEP = !hasCompletedLocationStep;
  const SECOND_STEP = hasCompletedLocationStep && !hasCompletedNotificationStep;
  const THIRD_STEP = hasCompletedLocationStep && hasCompletedNotificationStep && !hasCompletedSignInStep;
  const FOURTH_STEP =
    hasCompletedLocationStep && hasCompletedNotificationStep && hasCompletedSignInStep && !hasCompletedBiometricsStep;
  const FIFTH_STEP =
    hasCompletedLocationStep &&
    hasCompletedNotificationStep &&
    hasCompletedSignInStep &&
    hasCompletedBiometricsStep &&
    !hasCompletedQuickPinStep;

  useEffect(() => {
    const sub = InteractionManager.runAfterInteractions(() => {
      actionSheetRef.current?.show();
    });
    return () => sub?.cancel?.();
  }, []);

  const finishOnboarding = async () => {
    actionSheetRef.current?.hide();
    setTimeout(() => setHasCompletedOnboarding(true), 200);
  };

  useEffect(() => {
    if (tokens?.accessToken) {
      finishOnboarding();
    }
  }, [tokens?.accessToken, hasCompletedOnboarding]);

  return (
    <View style={styles.container}>
      <LottieView
        source={require('../../../assets/animations/onboarding.json')}
        autoPlay
        loop={true}
        style={{ height, width }}
      />
      <ActionSheet ref={actionSheetRef} gestureEnabled={false} closable={false}>
        {FIRST_STEP ? <LocationPremissions /> : null}
        {SECOND_STEP ? <NotificationsPremissions /> : null}
        {THIRD_STEP ? <SignIn onGuestPress={finishOnboarding} /> : null}
        {/* {FOURTH_STEP ? <Biometrics /> : null}
        {FIFTH_STEP ? <QuickPin /> : null} */}
      </ActionSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionSheet:{
    minHeight: 340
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
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
  },
});

export default OnboardingScreen;
