import { StyleSheet, Text, View, Pressable } from 'react-native';
import FastImage from 'react-native-fast-image';
import LottieView from 'lottie-react-native';
import { useEffect, useMemo, memo, useRef, useState } from 'react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useNavigation } from '@react-navigation/native';
import Haptics from '@mhpdev/react-native-haptics';

import { getEventDate } from '../../mappings/getEvents';
import { useAuthStore, useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../constants/routes';

type HomeCardProps = {
  id?: number;
  imageUrl?: string;
  title?: string;
  dates?: string[];
  venue?: string;
  isFavorite?: boolean;
  isLoading?: boolean;
  url?: string;
  customDateLabel?: string;
  onPressHeart?: (id: number) => void;
  onBannerClick?: (eventTitle: string, url: string) => void;
};

const favouriteAnimation = require('../../../assets/animations/Favourite.json');
const unFavouriteAnimation = require('../../../assets/animations/Unfavourite.json');

const HomeCard = (props: HomeCardProps) => {
  const { id, imageUrl, title, dates, venue, isFavorite, isLoading, url, customDateLabel, onPressHeart, onBannerClick } = props;
  const { venues } = useEventStore();
  const { isAuthenticated } = useAuthStore();
  const { fontScale, selectedLanguage, setCurrentUrl } = useUserStore();
  const navigation = useNavigation();
  const placeholderImage = require('../../../assets/images/placeholder.png');
  const date = useMemo(() => getEventDate(dates, selectedLanguage.code), [dates, selectedLanguage.code]);
  const lottieRef = useRef<LottieView>(null);
  const isPlayingRef = useRef(false);
  const isFavoriteRef = useRef(isFavorite);
  const pendingPlayRef = useRef(false);
  const isFirstRender = useRef(true);
  const [animKey, setAnimKey] = useState(0);
  const [lottieSource, setLottieSource] = useState(() => (isFavorite ? unFavouriteAnimation : favouriteAnimation));
  const CARD_HEIGHT = 237;
  const HEART_SIZE = 28;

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

  const handleCardPress = () => {
    if (url && title) {
      onBannerClick?.(title, url);
    }
    setCurrentUrl(url);
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
  };

  return isLoading ? (
    <SkeletonContent
      containerStyle={styles.container}
      isLoading={true}
      boneColor={Theme.colors.grey[600]}
      layout={[
        { key: 'image', width: 223, height: 127, borderRadius: 8 },
        { key: 'spacer', width: 0, height: 8, borderRadius: 8 },
        { key: 'title', width: 223, height: 18, borderRadius: 4 },
        { key: 'spacer1', width: 0, height: 26, borderRadius: 8 },
        { key: 'caption1', width: 223, height: 12, borderRadius: 4 },
        { key: 'spacer2', width: 0, height: 4, borderRadius: 8 },
        { key: 'caption2', width: 223, height: 12, borderRadius: 4 },
      ]}
    />
  ) : (
    <Pressable
      style={[styles.container, { height: fontScale > 1.2 ? CARD_HEIGHT + 48 * fontScale : CARD_HEIGHT }]}
      onPress={handleCardPress}
    >
      <FastImage source={{ uri: imageUrl }} style={styles.image} defaultSource={placeholderImage} />
      <Pressable
        style={[
          styles.favoriteButton,
          {
            height: HEART_SIZE * fontScale,
            width: HEART_SIZE * fontScale,
            borderRadius: (HEART_SIZE / 2) * fontScale,
          },
        ]}
        hitSlop={{ top: 22, bottom: 22, left: 22, right: 22 }}
        onPress={() => {
          if (!isAuthenticated) {
            onPressHeart(id);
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
          setTimeout(() => onPressHeart(id), 0);
        }}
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
      <Spacer spacing={8} />
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      <View style={styles.spacer} />
      <Text style={[styles.caption, styles.dateText]}>{customDateLabel ?? date}</Text>
      <Spacer spacing={2} />
      <Text style={[styles.caption, styles.venueText]} numberOfLines={1}>
        {venue ? venue : venues.byId?.[venue]?.name}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 239,
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 11,
    backgroundColor: Theme.colors.white,
    shadowColor: Theme.colors.grey[900],
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  favoriteButton: {
    backgroundColor: Theme.colors.white,
    zIndex: 1,
    position: 'absolute',
    top: 16,
    right: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 9,
    paddingBottom: 7,
    paddingLeft: 5,
    paddingRight: 6
  },
  image: {
    borderRadius: 8,
    width: 223,
    height: 127,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
    lineHeight: 20,
  },
  spacer: {
    flexGrow: 1,
  },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
    lineHeight: 17,
  },
  dateText: {
    color: Theme.colors.purple[500],
  },
  venueText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.grey[900],
    lineHeight: 20,
  },
});
export default memo(HomeCard);
