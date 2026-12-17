import React, { useEffect, useState } from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import LottieView from 'lottie-react-native';
import Haptics from '@mhpdev/react-native-haptics';

type Props = {
  /** One-way Lottie animation: first frame = inactive, last frame = active. */
  source: React.ComponentProps<typeof LottieView>['source'];
  isActive: boolean;
  /** False for logged-out users: the press is forwarded (e.g. to show a login prompt) without animating. */
  canToggle: boolean;
  disabled?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
};

/**
 * Toggle icon backed by a one-way Lottie animation (e.g. Follow, Heart).
 *
 * - Inactive        → first frame.
 * - Active          → last frame, including when the state loads already-active.
 * - Activate press  → plays the animation once and stays on the last frame.
 * - Deactivate      → back to the first frame (there is no reverse animation).
 */
const LottieToggleButton = ({ source, isActive, canToggle, disabled = false, size = 28, style, onPress }: Props) => {
  const [isAnimating, setIsAnimating] = useState(false);
  // Remounting the LottieView gives a clean start at frame 0 on both platforms
  // (same approach as the favourite heart in GenericCard).
  const [animKey, setAnimKey] = useState(0);

  // Activation failed and was rolled back → drop straight to the inactive frame.
  useEffect(() => {
    if (!isActive) setIsAnimating(false);
  }, [isActive]);

  const handlePress = () => {
    if (canToggle && !isActive) {
      Haptics.impact('heavy');
      setIsAnimating(true);
      setAnimKey((k) => k + 1);
    }
    onPress();
  };

  return (
    <Pressable
      style={style}
      onPress={handlePress}
      disabled={disabled || isAnimating}
      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
    >
      <LottieView
        key={animKey}
        source={source}
        loop={false}
        autoPlay={isAnimating}
        // While playing, the animation drives itself; otherwise pin it to the matching end state.
        progress={isAnimating ? undefined : isActive ? 1 : 0}
        style={{ width: size, height: size }}
        onAnimationFinish={(isCancelled) => {
          if (!isCancelled) setIsAnimating(false);
        }}
      />
    </Pressable>
  );
};

export default LottieToggleButton;
