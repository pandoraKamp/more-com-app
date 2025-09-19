import { Dimensions, Pressable, StyleSheet, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import FastImage from 'react-native-fast-image';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useNavigation } from '@react-navigation/native';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { memo, useMemo } from 'react';
import { getEventDate } from '../../mappings/getEvents';

type HomeCardProps = {
  id: number;
  imageUrl: string;
  title: string;
  dates: string[];
  venue: string;
  isFavorite: boolean;
  isLoading: boolean;
  style?: ViewStyle;
  url?: string;
  onPress?: () => void;
};
const placeholderImage = require('../../../assets/images/placeholder.png');

const HomeArtCard = (props: HomeCardProps) => {
  const { id, imageUrl, title, dates, venue, isFavorite, isLoading, style, url, onPress } = props;
  const { venues, favourites, setFavourites } = useEventStore();
  const { width: screenWidth } = Dimensions.get('window');
  const IMAGE_SIZE = 64;
  const PADDING_HORIZONTAL = 8;
  const navigation = useNavigation();
  const { setCurrentUrl } = useUserStore();
  const date = useMemo(() => getEventDate(dates), [dates]);

  const handleLikePress = (isLiked: boolean) => {
    const filtered = isLiked ? favourites.filter((eventId) => eventId !== id) : [...favourites, id];
    setFavourites(filtered);
  };
  const handleCardPress = () => {
    if (onPress) {
      onPress();
      return;
    }
    setCurrentUrl(url);
    navigation.navigate('EventDetails');
  };

  return isLoading ? (
    <View style={[styles.container, { width: 0.8 * screenWidth }]}>
      <SkeletonContent
        containerStyle={{ width: 64 }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[{ key: 'image', width: 64, height: 64, borderRadius: 8 }]}
      />
      <Spacer spacing={8} horizontal />
      <SkeletonContent
        containerStyle={{ flex: 1 }}
        isLoading={true}
        boneColor={Theme.colors.grey[600]}
        layout={[
          {
            key: 'title1',
            width: 0.8 * screenWidth - IMAGE_SIZE - 2 * PADDING_HORIZONTAL - 8,
            height: 18,
            borderRadius: 4,
          },
          { key: 'spacer', width: 0, height: 34, borderRadius: 4 },
          {
            key: 'title2',
            width: 0.8 * screenWidth - IMAGE_SIZE - 2 * PADDING_HORIZONTAL - 8,
            height: 12,
            borderRadius: 4,
          },
        ]}
      />
    </View>
  ) : (
    <Pressable style={[styles.container, { width: 0.8 * screenWidth }, style]} onPress={handleCardPress}>
      <FastImage source={{ uri: imageUrl }} style={styles.image} defaultSource={placeholderImage} />
      <Spacer spacing={8} horizontal />
      <View style={{ flex: 1 }}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <View style={{ flexGrow: 1 }} />
        <View style={styles.row}>
          <Text style={[styles.caption, styles.date]}>{date}</Text>
          <Spacer spacing={4} horizontal />
          <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
            {venue ? venue : venues.byId?.[venue]?.name}
          </Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.favoriteButton}
        hitSlop={{ top: 22, bottom: 22, left: 22, right: 22 }}
        onPress={() => handleLikePress(isFavorite)}
      >
        <MoreIcons
          name={isFavorite ? 'filled_heart' : 'heart'}
          size={13}
          color={isFavorite ? Theme.colors.purple[500] : Theme.colors.darkBlue[900]}
        />
      </TouchableOpacity>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    height: 80,
    borderRadius: 8,
    padding: 8,
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  favoriteButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    zIndex: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    borderRadius: 4,
    width: 64,
    height: 64,
  },
  title: {
    width: '90%',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  date: { color: Theme.colors.purple[500] },
  venue: { flex: 1, color: Theme.colors.grey[900] },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
});

export default memo(
  HomeArtCard,
  (prev, next) =>
    prev.imageUrl === next.imageUrl &&
    prev.title === next.title &&
    prev.date === next.date &&
    prev.venue === next.venue &&
    prev.isFavorite === next.isFavorite &&
    prev.url === next.url,
);
