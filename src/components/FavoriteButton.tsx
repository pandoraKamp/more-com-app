import { Pressable, StyleProp, ViewStyle } from 'react-native';
import LottieView from 'lottie-react-native';
import { useEffect, useRef, useState } from 'react';
import Haptics from '@mhpdev/react-native-haptics';

import { useAuthStore, useUserStore } from '@store';

const favouriteAnimation = require('../../assets/animations/Favourite.json');
const unFavouriteAnimation = require('../../assets/animations/Unfavourite.json');

const HEART_SIZE = 28;

type FavoriteButtonProps = {
  id?: number;
  isFavorite?: boolean;
  onPress?: (id: number) => void;
  style?: StyleProp<ViewStyle>;
};

const FavoriteButton = ({ id, isFavorite, onPress, style }: FavoriteButtonProps) => {
  const { isAuthenticated } = useAuthStore();
  const { fontScale } = useUserStore();
  const lottieRef = useRef<LottieView>(null);
  const isPlayingRef = useRef(false);
  const isFavoriteRef = useRef(isFavorite);
  const pendingPlayRef = useRef(false);
  const isFirstRender = useRef(true);
  const [animKey, setAnimKey] = useState(0);
  const [lottieSource, setLottieSource] = useState(() =>
    isFavorite ? unFavouriteAnimation : favouriteAnimation,
  );

  useEffect(() => {
    isFavoriteRef.current = isFavorite;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (!isPlayingRef.current) {
      setLottieSource(isFavorite ? unFavouriteAnimation : favouriteAnimation);
      setAnimKey((k) => k + 1);
    }
  }, [isFavorite]);

  useEffect(() => {
    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      lottieRef.current?.play();
    }
  }, [animKey]);

  const handlePress = () => {
    if (!isAuthenticated) {
      onPress?.(id);
      return;
    }
    if (isPlayingRef.current) return;
    isPlayingRef.current = true;
    !isFavorite && Haptics.impact('heavy');
    const correctSource = isFavorite ? unFavouriteAnimation : favouriteAnimation;
    if (lottieSource !== correctSource) {
      pendingPlayRef.current = true;
      setLottieSource(correctSource);
      setAnimKey((k) => k + 1);
    } else {
      lottieRef.current?.play();
    }
    setTimeout(() => onPress?.(id), 0);
  };

  return (
    <Pressable
      style={[
        {
          height: HEART_SIZE * fontScale,
          width: HEART_SIZE * fontScale,
          borderRadius: (HEART_SIZE / 2) * fontScale,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
      hitSlop={{ top: 22, bottom: 22, left: 22, right: 22 }}
      onPress={handlePress}
    >
      <LottieView
        key={animKey}
        ref={lottieRef}
        source={lottieSource}
        autoPlay={false}
        loop={false}
        style={{
          height: HEART_SIZE * fontScale,
          width: HEART_SIZE * fontScale,
        }}
        onAnimationFinish={() => {
          isPlayingRef.current = false;
          const playedFavourite = lottieSource === favouriteAnimation;
          if (playedFavourite !== isFavoriteRef.current) {
            setLottieSource(isFavoriteRef.current ? unFavouriteAnimation : favouriteAnimation);
            setAnimKey((k) => k + 1);
          }
        }}
      />
    </Pressable>
  );
};

export default FavoriteButton;
