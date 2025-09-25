import { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, Platform, StyleSheet, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import LocationPremissions from './LocationPermissions';
import LottieView from 'lottie-react-native';

import { useUserStore } from '@store';

import NotificationsPremissions from './NotificationsPermissions';

import { Theme } from '@theme';
import Cookies from './Cookies';
import Spacer from '@components/Spacer';

const animation = require('../../../assets/animations/onboarding.json');

const OnboardingScreen = ({ navigation }) => {
  const actionSheetRef = useRef<ActionSheetRef>(null);
  const lottieRef = useRef<LottieView>(null);
  const fade = useRef(new Animated.Value(0)).current;
  const { width, height } = Dimensions.get('window');
  const { hasAcceptedCookies, hasCompletedLocationStep, hasCompletedNotificationStep } = useUserStore();

  const FIRST_STEP = !hasAcceptedCookies;
  const SECOND_STEP = hasAcceptedCookies && !hasCompletedLocationStep;
  const THIRD_STEP = hasAcceptedCookies && hasCompletedLocationStep && !hasCompletedNotificationStep;
  const FOURTH_STEP = hasAcceptedCookies && hasCompletedLocationStep && !hasCompletedNotificationStep;

  useEffect(() => {
    if (hasCompletedNotificationStep) {
      // Pause animation and hide ActionSheet
      lottieRef.current?.pause();
      actionSheetRef.current?.hide();
      // Add delay to allow ActionSheet to fully close before navigating
      setTimeout(() => {
        navigation.navigate('LoginScreen');
      }, 300);
    }
  }, [hasCompletedNotificationStep, navigation]);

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
      });
    }, 300);

    return () => clearTimeout(id);
  }, [fade]);

  return (
    <View style={styles.container}>
      <Animated.View style={{ opacity: fade }}>
        <LottieView ref={lottieRef} source={animation} autoPlay={false} loop style={{ height, width }} />
      </Animated.View>
      <View style={{ width: '100%' }}>
        <ActionSheet ref={actionSheetRef} gestureEnabled={false} closable={false} defaultOverlayOpacity={0}>
          {FIRST_STEP ? <Cookies /> : null}
          {SECOND_STEP ? <LocationPremissions /> : null}
          {THIRD_STEP ? <NotificationsPremissions /> : null}
          {FIRST_STEP || SECOND_STEP || THIRD_STEP || FOURTH_STEP ? <Spacer spacing={32} /> : null}
        </ActionSheet>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.colors.purple[500],
  },
  actionSheet: {
    minHeight: 340,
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
