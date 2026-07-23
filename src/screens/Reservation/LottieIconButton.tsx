import Haptics from '@mhpdev/react-native-haptics';
import LottieView from 'lottie-react-native';
import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Pressable, PressableStateCallbackType, StyleProp, ViewStyle } from 'react-native';

export type LottieIconButtonHandle = {
  play: () => void;
};

type LottieIconButtonProps = {
  source: React.ComponentProps<typeof LottieView>['source'];
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
  triggerOnFinish?: boolean;
};

const LottieIconButton = forwardRef<LottieIconButtonHandle, LottieIconButtonProps>(({
  source,
  onPress,
  disabled = false,
  size = 24,
  style,
  triggerOnFinish = false,
}, forwardedRef) => {
  const ref = useRef<LottieView>(null);
  const isPlayingRef = useRef(false);
  // On Android, reset() fires onAnimationFinish asynchronously. We use this flag to
  // distinguish real animation-finish events from spurious ones caused by reset().
  // It starts true (no animation has played yet) and is cleared only when triggerPlay runs.
  const didHandleFinish = useRef(true);
  const latestSourceRef = useRef(source);
  const [currentSource, setCurrentSource] = useState(source);

  const triggerPlay = () => {
    if (isPlayingRef.current) return;
    if (disabled) {
      Haptics.notification('error');
      return;
    }
    didHandleFinish.current = false;
    isPlayingRef.current = true;
    ref.current?.play();
    if (!triggerOnFinish) {
      setTimeout(onPress, 0);
    }
  };

  useImperativeHandle(forwardedRef, () => ({ play: triggerPlay }));

  useEffect(() => {
    latestSourceRef.current = source;
    if (!isPlayingRef.current) {
      setCurrentSource(source);
    }
  }, [source]);

  useEffect(() => {
    if (!isPlayingRef.current) {
      ref.current?.reset();
    }
  }, [currentSource]);

  return (
    <Pressable
      onPress={triggerPlay}
      style={style}
      disabled={disabled}
    >
      <LottieView
        ref={ref}
        source={currentSource}
        autoPlay={false}
        loop={false}
        style={{ width: size, height: size }}
        onAnimationFinish={() => {
          // Guard: reset() on Android fires this callback spuriously.
          // Once we've handled the real finish, ignore all subsequent callbacks
          // until the next triggerPlay clears this flag.
          if (didHandleFinish.current) return;
          didHandleFinish.current = true;
          isPlayingRef.current = false;
          setCurrentSource(latestSourceRef.current);
          ref.current?.reset();
          if (triggerOnFinish && !disabled) {
            onPress();
          }
        }}
      />
    </Pressable>
  );
});

export default LottieIconButton;
