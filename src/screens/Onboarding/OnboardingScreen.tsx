import { useContext, useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import LocationPremissions from './LocationPermissions';
import LottieView from 'lottie-react-native';
import { useSafeAreaInsets, initialWindowMetrics } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

import { useUserStore } from '@store';
import { SplashContext } from '../../../InitializationWrapper';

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
  const bottomInset = initialWindowMetrics?.insets.bottom ?? 0;
  const { hasAcceptedTerms, hasCompletedLocationStep, hasCompletedNotificationStep } = useUserStore();
  const isFocused = useIsFocused();
  const isSplashDone = useContext(SplashContext);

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
    if (!isSplashDone) return;
    Animated.timing(fade, {
      toValue: 1,
      duration: 500,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      lottieRef.current?.play();
      actionSheetRef.current?.show();
    });
  }, [isSplashDone, fade]);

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
            <Spacer spacing={Platform.OS === 'ios' ? 48 : Math.max(32, bottomInset)} />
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
    backgroundColor: Theme.colors.white,
  },
  lottie: {
    width: '100%',
    height: '100%',
  },
});

export default OnboardingScreen;
