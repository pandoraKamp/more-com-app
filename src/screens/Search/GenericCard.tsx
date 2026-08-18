import { Dimensions, Platform, StyleSheet, Text, View, ViewStyle, Pressable } from 'react-native';
import FastImage from 'react-native-fast-image';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useNavigation } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import Haptics from '@mhpdev/react-native-haptics';

import { useAuthStore, useEventStore, useUserStore } from '@store';
import { getEventDate } from '../../mappings/getEvents';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../constants/routes';

const favouriteAnimation = require('../../../assets/animations/Favourite.json');
const unFavouriteAnimation = require('../../../assets/animations/Unfavourite.json');

type GenericCardProps = {
  id: number;
  code: string;
  imageUrl: string;
  title: string;
  dates: string[];
  venue: string;
  isFavorite: boolean;
  isLoading: boolean;
  style?: ViewStyle;
  url?: string;
  onPress?: () => void;
  onHeartPress: (id: number) => void;
  imageSize?: number;
  containerHeight?: number;
  onBannerClick?: (eventTitle: string, url: string) => void;
};
const placeholderImage = require('../../../assets/images/placeholder.png');

const GenericCard = (props: GenericCardProps) => {
  const {
    id,
    code,
    imageUrl,
    title,
    dates,
    venue,
    isFavorite,
    isLoading,
    style,
    url,
    onPress,
    onHeartPress,
    imageSize = 75,
    containerHeight = 88,
    onBannerClick,
  } = props;
  const { venues, setSelectedEventGroupCode, setSelectedEntityType, setSelectedArtistNodeId } = useEventStore();
  const { isAuthenticated } = useAuthStore();
  const { fontScale, setCurrentUrl, selectedLanguage } = useUserStore();
  const { width: screenWidth } = Dimensions.get('window');
  const IMAGE_SIZE = imageSize * fontScale;
  const CONTAINER_HEIGHT = containerHeight * fontScale;
  const PADDING_HORIZONTAL = 16;
  const INNER_PADDING_HORIZONTAL = 8;
  const IMAGE_TITLE_HORIZONTAL_SPACING = 8;
  const HEART_SIZE = 28;
  const SKELETON_WIDTH =
    screenWidth - IMAGE_SIZE - 2 * PADDING_HORIZONTAL - 2 * INNER_PADDING_HORIZONTAL - IMAGE_TITLE_HORIZONTAL_SPACING;
  const navigation = useNavigation();
  const date = useMemo(() => getEventDate(dates, selectedLanguage.code), [dates, selectedLanguage.code]);
  const lottieRef = useRef<LottieView>(null);
  const isPlayingRef = useRef(false);
  const isFavoriteRef = useRef(isFavorite);
  const pendingPlayRef = useRef(false);
  const isFirstRender = useRef(true);
  const [animKey, setAnimKey] = useState(0);
  const [lottieSource, setLottieSource] = useState(() => (isFavorite ? unFavouriteAnimation : favouriteAnimation));

  useEffect(() => {
    isFavoriteRef.current = isFavorite;
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    // External isFavorite change (e.g. fetch, rollback) — remount to correct frame
    if (!isPlayingRef.current) {
      setLottieSource(isFavorite ? unFavouriteAnimation : favouriteAnimation);
      setAnimKey((k) => k + 1);
    }
  }, [isFavorite]);

  // After remount triggered by press, play the newly-loaded animation.
  // On iOS, also explicitly reset to frame 0 when not playing — without this,
  // the first few cards in a FlatList can show the last frame of unFavouriteAnimation
  // (white heart) instead of frame 0 (purple heart) on initial mount.
  useEffect(() => {
    if (pendingPlayRef.current) {
      pendingPlayRef.current = false;
      lottieRef.current?.play();
    } else if (Platform.OS === 'ios') {
      lottieRef.current?.reset();
    }
  }, [animKey]);

  const handleCardPress = () => {
    if (onPress) {
      onPress();
      return;
    }
    if (url && title) {
      onBannerClick?.(title, url);
    }
    setCurrentUrl(url);
    setSelectedEventGroupCode(code);
    setSelectedEntityType('event');
    setSelectedArtistNodeId(null);
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
  };

  return isLoading ? (
    <View style={[styles.container, { height: CONTAINER_HEIGHT }]}>
      <SkeletonContent
        containerStyle={{ width: IMAGE_SIZE }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'image', width: IMAGE_SIZE, height: IMAGE_SIZE, borderRadius: 4 }]}
      />
      <Spacer spacing={8} horizontal />
      <SkeletonContent
        containerStyle={{ flex: 1 }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[
          {
            key: 'title1',
            width: SKELETON_WIDTH,
            height: 14,
            borderRadius: 4,
          },
          { key: 'spacer', width: 0, height: 26 },
          {
            key: 'title2',
            width: SKELETON_WIDTH,
            height: 12,
            borderRadius: 4,
          },
          { key: 'spacer2', width: 0, height: 8 },
          {
            key: 'title3',
            width: SKELETON_WIDTH,
            height: 12,
            borderRadius: 4,
          },
        ]}
      />
    </View>
  ) : (
    <Pressable
      style={[styles.container, { width: fontScale > 1.6 ? 0.8 * screenWidth * fontScale : 0.8 * screenWidth }, style]}
      onPress={handleCardPress}
    >
      <FastImage
        key={imageUrl}
        source={{ uri: imageUrl }}
        style={[styles.image, { width: IMAGE_SIZE, height: IMAGE_SIZE }]}
        defaultSource={placeholderImage}
      />
      <Spacer spacing={8} horizontal />
      <View style={styles.innerContainer}>
        <View>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
        </View>
        <View>
          <Text style={[styles.caption, styles.date]} numberOfLines={1}>
            {date}
          </Text>
          <Spacer spacing={2} />
          <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
            {venue ? venue : venues.byId?.[venue]?.name}
          </Text>
        </View>
      </View>
      <Pressable
        style={styles.favoriteButton}
        hitSlop={{ top: 22, bottom: 22, left: 22, right: 22 }}
        onPress={() => {
          if (!isAuthenticated) {
            onHeartPress(id);
            return;
          }
          if (isPlayingRef.current) return;
          isPlayingRef.current = true;
          !isFavorite && Haptics.impact('heavy');
          // Switch to the correct animation for this direction.
          // Use key-based remount so Android gets a clean native init at frame 0,
          // avoiding the bridge-timing flash that reset() causes.
          const correctSource = isFavorite ? unFavouriteAnimation : favouriteAnimation;
          if (lottieSource !== correctSource) {
            pendingPlayRef.current = true;
            setLottieSource(correctSource);
            setAnimKey((k) => k + 1);
          } else {
            lottieRef.current?.play();
          }
          setTimeout(() => onHeartPress(id), 0);
        }}
      >
        <LottieView
          key={animKey}
          ref={lottieRef}
          source={lottieSource}
          autoPlay={false}
          loop={false}
          style={{
            height: fontScale > 1.2 ? HEART_SIZE * fontScale : HEART_SIZE,
            width: fontScale > 1.2 ? HEART_SIZE * fontScale : HEART_SIZE,
          }}
          onAnimationFinish={() => {
            isPlayingRef.current = false;
            // Stay at the last frame — it's already the correct visual state.
            // Source will be switched (with a clean remount) on the next tap.
            // If isFavorite rolled back during the animation, fix display now.
            const playedFavourite = lottieSource === favouriteAnimation;
            if (playedFavourite !== isFavoriteRef.current) {
              setLottieSource(isFavoriteRef.current ? unFavouriteAnimation : favouriteAnimation);
              setAnimKey((k) => k + 1);
            }
          }}
        />
      </Pressable>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 8,
    padding: 8,
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    shadowColor: Theme.colors.grey[900],
    shadowOffset: { height: 1, width: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  innerContainer: { flex: 1, justifyContent: 'space-between' },
  row: { flexDirection: 'row', alignItems: 'center' },
  favoriteButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  image: {
    borderRadius: 4,
  },
  title: {
    width: '90%',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  date: { color: Theme.colors.purple[500], lineHeight: 17 },

  venue: { color: Theme.colors.grey[900], lineHeight: 16, fontFamily: Theme.fonts.fontFamily.normal },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
});

export default memo(GenericCard, (prev, next) => {
  const datesEqual =
    prev.dates === next.dates ||
    (prev.dates.length === next.dates.length && prev.dates.every((date, idx) => date === next.dates[idx]));

  return (
    prev.id === next.id &&
    prev.imageUrl === next.imageUrl &&
    prev.title === next.title &&
    datesEqual &&
    prev.venue === next.venue &&
    prev.isFavorite === next.isFavorite &&
    prev.isLoading === next.isLoading &&
    prev.onHeartPress === next.onHeartPress &&
    prev.url === next.url
  );
});
