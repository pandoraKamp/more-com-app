import { useEffect, useState } from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import LottieView from 'lottie-react-native';
import Haptics from '@mhpdev/react-native-haptics';

const followAnimation = require('../../../../assets/animations/Follow.json');

type Props = {
  isFollowing: boolean;
  /** False for logged-out users: the press is forwarded (e.g. to show a login prompt) without animating. */
  canFollow: boolean;
  disabled?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
  onPress: () => void;
};

/**
 * Follow icon backed by the one-way Follow.json animation.
 *
 * - Not following → first frame.
 * - Following     → last frame (purple), including when the status loads already-followed.
 * - Follow press  → plays the animation once and stays on the last frame.
 * - Unfollow      → back to the first frame (there is no unfollow animation).
 */
const ArtistFollowButton = ({ isFollowing, canFollow, disabled = false, size = 28, style, onPress }: Props) => {
  const [isAnimating, setIsAnimating] = useState(false);
  // Remounting the LottieView gives a clean start at frame 0 on both platforms
  // (same approach as the favourite heart in GenericCard).
  const [animKey, setAnimKey] = useState(0);

  // Follow failed and was rolled back → drop straight to the unfollowed frame.
  useEffect(() => {
    if (!isFollowing) setIsAnimating(false);
  }, [isFollowing]);

  const handlePress = () => {
    if (canFollow && !isFollowing) {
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
        source={followAnimation}
        loop={false}
        autoPlay={isAnimating}
        // While playing, the animation drives itself; otherwise pin it to the matching end state.
        progress={isAnimating ? undefined : isFollowing ? 1 : 0}
        style={{ width: size, height: size }}
        onAnimationFinish={(isCancelled) => {
          if (!isCancelled) setIsAnimating(false);
        }}
      />
    </Pressable>
  );
};

export default ArtistFollowButton;
