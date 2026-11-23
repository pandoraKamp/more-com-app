import { StyleSheet, Text, View, Pressable } from 'react-native';
import FastImage from 'react-native-fast-image';
import { useMemo, memo } from 'react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';
import { StackActions, useNavigation } from '@react-navigation/native';

import { getEventDate } from '../../mappings/getEvents';
import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import FavoriteButton from '@components/FavoriteButton';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../constants/routes';

type HomeCardProps = {
  id?: number;
  code?: string;
  imageUrl?: string;
  title?: string;
  dates?: string[];
  venue?: string;
  isFavorite?: boolean;
  isLoading?: boolean;
  url?: string;
  customDateLabel?: string;
  /** Push a new details screen instead of navigating (needed when already on EVENT_DETAILS, e.g. the artist page). */
  push?: boolean;
  /** The heart is only shown when this is provided. */
  onPressHeart?: (id: number) => void;
  onBannerClick?: (eventTitle: string, url: string) => void;
};

const CARD_HEIGHT = 237;

const HomeCard = (props: HomeCardProps) => {
  const {
    id,
    code,
    imageUrl,
    title,
    dates,
    venue,
    isFavorite,
    isLoading,
    url,
    customDateLabel,
    push,
    onPressHeart,
    onBannerClick,
  } = props;
  const { venues, setSelectedEventGroupCode, setSelectedEntityType, setSelectedArtistNodeId } = useEventStore();
  const { fontScale, selectedLanguage, setCurrentUrl } = useUserStore();
  const navigation = useNavigation();
  const placeholderImage = require('../../../assets/images/placeholder.png');
  const date = useMemo(() => getEventDate(dates, selectedLanguage.code), [dates, selectedLanguage.code]);

  const handleCardPress = () => {
    if (url && title) {
      onBannerClick?.(title, url);
    }
    setCurrentUrl(url);
    setSelectedEventGroupCode(code);
    // setSelectedEventGroupCode('evg_qakaraiskakis_1143_38');
    // setSelectedEventGroupCode('evg_qatestsimpleevent_1644_38');
    // setSelectedEventGroupCode('evg_qanonnumberedeventdinocon_1209_38');
    setSelectedEntityType('event');
    setSelectedArtistNodeId(null);
    if (push) {
      navigation.dispatch(StackActions.push(COMMON_ROUTES.EVENT_DETAILS));
    } else {
      navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
    }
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
      <FavoriteButton id={id} isFavorite={isFavorite} onPress={onPressHeart} style={styles.favoriteButton} />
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
    paddingTop: 9,
    paddingBottom: 7,
    paddingLeft: 5,
    paddingRight: 6,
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
