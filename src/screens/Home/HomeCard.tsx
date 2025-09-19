import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { useEventStore, useUserStore } from '@store';
import { useNavigation } from '@react-navigation/native';
import { useMemo } from 'react';
import { getEventDate } from '../../mappings/getEvents';

type HomeCardProps = {
  id?: number;
  imageUrl?: string;
  title?: string;
  dates?: string[];
  venue?: string;
  isFavorite?: boolean;
  isLoading?: boolean;
  url?: string;
};

const HomeCard = (props: HomeCardProps) => {
  const { id, imageUrl, title, dates, venue, isFavorite, isLoading, url } = props;
  const { venues, favourites, setFavourites } = useEventStore();
  const navigation = useNavigation();
  const { setCurrentUrl } = useUserStore();
  const placeholderImage = require('../../../assets/images/placeholder.png');
  const date = useMemo(() => getEventDate(dates), [dates]);

  const handleLikePress = (isLiked: boolean) => {
    const filtered = isLiked ? favourites.filter((eventId) => eventId !== id) : [...favourites, id];
    setFavourites(filtered);
  };

  const handleCardPress = () => {
    setCurrentUrl(url);
    navigation.navigate('EventDetails');
  };

  return isLoading ? (
    <SkeletonContent
      containerStyle={styles.container}
      isLoading={true}
      boneColor={Theme.colors.grey[600]}
      useNativeDriver={false}
      layout={[
        { key: 'image', width: 223, height: 127, borderRadius: 8 },
        { key: 'spacer', width: 0, height: 8, borderRadius: 8 },
        { key: 'title', width: 223, height: 18, borderRadius: 8 },
        { key: 'spacer1', width: 0, height: 26, borderRadius: 8 },
        { key: 'caption1', width: 223, height: 12, borderRadius: 8 },
        { key: 'spacer2', width: 0, height: 4, borderRadius: 8 },
        { key: 'caption2', width: 223, height: 12, borderRadius: 8 },
      ]}
    />
  ) : (
    <Pressable style={styles.container} onPress={handleCardPress}>
      <FastImage source={{ uri: imageUrl }} style={styles.image} defaultSource={placeholderImage} />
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
      <Spacer spacing={8} />
      <Text style={styles.title} numberOfLines={2}>
        {title}
      </Text>
      <View style={{ flexGrow: 1 }} />
      <Text style={[styles.caption, { color: Theme.colors.purple[500] }]}>{date}</Text>
      <Spacer spacing={2} />
      <Text style={[styles.caption, { color: Theme.colors.grey[900] }]}>
        {venue ? venue : venues.byId?.[venue]?.name}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    width: 239,
    height: 227,
    borderRadius: 8,
    paddingTop: 8,
    paddingHorizontal: 8,
    paddingBottom: 12,
    backgroundColor: Theme.colors.white,
  },
  favoriteButton: {
    height: 24,
    width: 24,
    borderRadius: 12,
    backgroundColor: Theme.colors.white,
    zIndex: 1,
    position: 'absolute',
    top: 16,
    right: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 1,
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
  },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
});
export default HomeCard;
