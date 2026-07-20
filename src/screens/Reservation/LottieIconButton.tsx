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
  const latestSourceRef = useRef(source);
  const [currentSource, setCurrentSource] = useState(source);

  const triggerPlay = () => {
    if (isPlayingRef.current) return;
    if (disabled) {
      Haptics.notification('error');
    }
    isPlayingRef.current = true;
    ref.current?.play();
    if (!triggerOnFinish && !disabled) {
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
    >
      <LottieView
        ref={ref}
        source={currentSource}
        autoPlay={false}
        loop={false}
        style={{ width: size, height: size }}
        onAnimationFinish={() => {
          isPlayingRef.current = false;
          setCurrentSource(latestSourceRef.current);
          ref.current?.reset();
          if (triggerOnFinish) {
            onPress();
          }
        }}
      />
    </Pressable>
  );
});

export default LottieIconButton;
