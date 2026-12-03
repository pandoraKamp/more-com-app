import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, View, StatusBar } from 'react-native';
import LottieView from 'lottie-react-native';
import { Theme } from '@theme';

// Christmas splash (seasonal). To restore the regular splash, switch back to
// splashscreen_idea_4_opt.json, drop the snow layer and revert the background colors.
import splashAnimation from '../../assets/animations/Christmas_Splash_Screen.json';
import snowAnimation from '../../assets/animations/Snowing.json';
const ANIMATION_DURATION_MS = Math.ceil((splashAnimation.op / splashAnimation.fr) * 1000);

interface SplashScreenProps {
  onAnimationFinish?: () => void;
  onReady?: () => void;
}

const SplashScreen = React.memo(forwardRef<LottieView, SplashScreenProps>((props, ref) => {
  const { onAnimationFinish, onReady } = props;
  const lottieRef = useRef<LottieView>(null);
  const snowRef = useRef<LottieView>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasFinishedRef = useRef(false);
  const hasStartedPlayingRef = useRef(false);

  const finish = () => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    onAnimationFinish?.();
  };

  useImperativeHandle(ref, () => {
    const instance = lottieRef.current!;
    return Object.create(instance, {
      play: {
        value: (...args: Parameters<LottieView['play']>) => {
          hasStartedPlayingRef.current = true;
          timeoutRef.current = setTimeout(finish, ANIMATION_DURATION_MS);
          instance?.play(...args);
          snowRef.current?.play();
        },
      },
    }) as LottieView;
  });

  const handleFinish = () => {
    if (!hasStartedPlayingRef.current) return;
    finish();
  };

  return (
    <View style={styles.container} onLayout={() => onReady?.()}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <LottieView
        ref={lottieRef}
        source={splashAnimation}
        autoPlay={false}
        loop={false}
        renderMode="AUTOMATIC"
        hardwareAccelerationAndroid
        onAnimationFinish={handleFinish}
        style={styles.lottie}
      />
      <LottieView
        ref={snowRef}
        source={snowAnimation}
        autoPlay={false}
        loop={false}
        renderMode="SOFTWARE"
        style={styles.lottie}
      />
    </View>
  );
}));

export default SplashScreen;

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Theme.colors.darkBlue[900],
    justifyContent: 'center',
    alignItems: 'center',
  },
  lottie: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
  },
});
