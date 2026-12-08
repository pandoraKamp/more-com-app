import { useCallback, useEffect, useMemo } from 'react';
import { Dimensions, FlatList, Image, Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import Config from 'react-native-config';

import { useEventDetailsStore, useEventStore, useUserStore } from '@store';
import { getEventDate } from '../../mappings/getEvents';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';
import { COMMON_ROUTES } from '../../constants/routes';

const SWIPE_THRESHOLD = -80;
const SCREEN_WIDTH = Dimensions.get('window').width;

const SwipeableItem = ({
  children,
  onDelete,
  itemId,
}: {
  children: React.ReactNode;
  onDelete: () => void;
  itemId: string | number;
}) => {
  const translateX = useSharedValue(0);
  const itemHeight = useSharedValue<number | null>(null);

  useEffect(() => {
    cancelAnimation(translateX);
    translateX.value = withTiming(0, { duration: 0 });
    itemHeight.value = null;
  }, [itemId]);

  const handleDelete = useCallback(() => {
    onDelete();
  }, [onDelete]);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .failOffsetY([-5, 5])
    .onUpdate((event) => {
      // Only allow left swipe
      if (event.translationX < 0) {
        translateX.value = event.translationX;
      }
    })
    .onEnd((event) => {
      if (event.translationX < SWIPE_THRESHOLD || event.velocityX < -500) {
        // Swipe past threshold or fast swipe - slide off and delete
        translateX.value = withTiming(-SCREEN_WIDTH, { duration: 200 }, (finished) => {
          if (finished) {
            runOnJS(handleDelete)();
          }
        });
        if (itemHeight.value !== null) {
          itemHeight.value = withTiming(0, { duration: 200 });
        }
      } else {
        // Snap back
        translateX.value = withSpring(0, { damping: 20, stiffness: 200 });
      }
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
    backgroundColor: Theme.colors.grey[300],
  }));

  const deleteBackgroundStyle = useAnimatedStyle(() => ({
    // Show bin when swiping left, hide when sliding off screen
    opacity: translateX.value < 0 && translateX.value > -200 ? Math.min(-translateX.value / 80, 1) : 0,
  }));

  const containerStyle = useAnimatedStyle(() => ({
    height: itemHeight.value !== null ? itemHeight.value : undefined,
    overflow: 'hidden' as const,
  }));

  return (
    <Animated.View
      style={containerStyle}
      onLayout={(e) => {
        if (itemHeight.value === null) {
          itemHeight.value = e.nativeEvent.layout.height;
        }
      }}
    >
      <View style={{ position: 'relative', overflow: 'hidden' }}>
        <Animated.View style={[styles.deleteBackground, deleteBackgroundStyle]}>
          <View style={styles.deleteButton}>
            <MoreIcons name={'bin'} color={Theme.colors.white} size={24} />
          </View>
        </Animated.View>
        <GestureDetector gesture={panGesture}>
          <Animated.View style={animatedStyle}>{children}</Animated.View>
        </GestureDetector>
      </View>
    </Animated.View>
  );
};

const RecentlySearched = () => {
  const t = useT();
  const {
    events,
    venues,
    recentlySearchedEvents,
    recentlySearchedVenues,
    recentlySearchedArtists,
    setRecentlySearchedVenues,
    setRecentlySearchedEvents,
    setRecentlySearchedArtists,
  } = useEventStore();
  const { setSelectedEventGroupCode } = useEventStore();
  const { width: screenWidth } = Dimensions.get('window');
  const placeholderImage = require('../../../assets/images/placeholder.png');
  const placeholder_location_image = require('../../../assets/images/location_placeholder.png');
  const placeholder_artist_image = require('../../../assets/images/artist_placeholder.png');
  const navigation = useNavigation();
  const setSelectedVenueCode = useEventDetailsStore((state) => state.setSelectedVenueCode);
  const { selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const filteredEvents = useMemo(
    () => recentlySearchedEvents.filter((eventId: string) => events.ids.includes(eventId)),
    [recentlySearchedEvents, events],
  );

  const handleNavigateToEvent = useCallback(
    (code: string, url: string) => {
      setCurrentUrl(`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${url}`);
      setSelectedEventGroupCode(code);
      navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
    },
    [selectedCountry, selectedLanguage],
  );

  // Artist / venue pages share currentUrl as their link.
  const handleNavigateToVenue = useCallback((venueCode?: string, url?: string) => {
    setCurrentUrl(url ? `${Config.MINI_SITE_URL}${url}` : '');
    setSelectedVenueCode(venueCode);
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS, { isVenue: true });
  }, []);

  const handleNavigateToArtist = useCallback((artistNodeId: number, url?: string) => {
    setCurrentUrl(url ? `${Config.MINI_SITE_URL}${url}` : '');
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS, { artistNodeId });
  }, []);

  const handleDelete = useCallback(
    (item: number | { resultId: number }) => {
      const itemId = typeof item === 'number' ? item : item.resultId;
      if (recentlySearchedEvents.includes(itemId)) {
        setRecentlySearchedEvents(recentlySearchedEvents.filter((eventId) => eventId !== itemId));
      } else if (recentlySearchedVenues.some((venue) => venue.resultId === itemId)) {
        setRecentlySearchedVenues(recentlySearchedVenues.filter((venue) => venue.resultId !== itemId));
      } else {
        setRecentlySearchedArtists(recentlySearchedArtists.filter((artist) => artist.resultId !== itemId));
      }
    },
    [
      recentlySearchedEvents,
      recentlySearchedVenues,
      recentlySearchedArtists,
      setRecentlySearchedEvents,
      setRecentlySearchedVenues,
      setRecentlySearchedArtists,
    ],
  );

  const renderEventItem = useCallback(
    ({ item }: { item: number }) => {
      const event = events.byId[item];
      const url = event.redirectUrl;
      const venue = event?.venue;
      const date = getEventDate(event.dates, selectedLanguage.code);
      return (
        <SwipeableItem
          itemId={item}
          onDelete={() => {
            Keyboard.dismiss();
            handleDelete(item);
          }}
        >
          <Pressable style={styles.swipeableCard} onPress={() => handleNavigateToEvent(event.code, url)}>
            <FastImage source={{ uri: event?.imageUrl }} style={styles.image} defaultSource={placeholderImage} />
            <Spacer spacing={8} horizontal />
            <View>
              <View style={{ flex: 1, width: screenWidth - 32 - 40 - 8, paddingRight: 8 }}>
                <Text style={styles.title} numberOfLines={2}>
                  {event?.name}
                </Text>
                <Spacer spacing={4} />
                <View style={styles.row}>
                  <Text style={[styles.caption, styles.date]}>{date}</Text>
                  <Spacer spacing={4} horizontal />
                  <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
                    {venue ? venue : venues.byId?.[venue]?.name}
                  </Text>
                </View>
              </View>
            </View>
          </Pressable>
        </SwipeableItem>
      );
    },
    [events, handleDelete, handleNavigateToEvent, placeholderImage, screenWidth, venues, selectedLanguage.code],
  );

  const renderVenueItem = useCallback(
    ({ item }: { item: any }) => {
      // item is now a Result object with { title, description, url, resultId, type, code }
      const venue = typeof item === 'number' ? venues.byId[item] : item;
      if (!venue) return null;
      const url = typeof item === 'number' ? venue?.venueUrl : venue.url;
      const venueName = typeof item === 'number' ? venue?.name : venue.title;
      const venueDescription =
        typeof item === 'number' ? (venue?.city ? `${venue?.city}, ${venue?.area}` : null) : venue.description;

      return (
        <SwipeableItem
          itemId={typeof item === 'number' ? item : item.resultId}
          onDelete={() => {
            Keyboard.dismiss();
            handleDelete(item);
          }}
        >
          <Pressable
            style={styles.swipeableCard}
            onPress={() => {
              const result = venue as { code?: string; url?: string } | undefined;
              handleNavigateToVenue(result?.code, result?.url);
            }}
          >
            <Image style={styles.image} source={placeholder_location_image} />
            <Spacer spacing={8} horizontal />
            <View>
              <View style={{ flex: 1, width: screenWidth - 32 - 40 - 8, paddingRight: 8 }}>
                <Text style={styles.title} numberOfLines={2}>
                  {venueName}
                </Text>
                <View style={{ flexGrow: 1 }} />
                {venueDescription ? (
                  <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
                    {venueDescription}
                  </Text>
                ) : null}
              </View>
            </View>
          </Pressable>
        </SwipeableItem>
      );
    },
    [venues, handleDelete, handleNavigateToEvent, placeholderImage, screenWidth],
  );

  const renderArtistItem = useCallback(
    ({ item }: { item: any }) => {
      // item is now a Result object with { title, description, url, resultId, type, code }
      const artist = typeof item === 'number' ? null : item;
      if (!artist) return null;
      const url = artist.url;
      const artistName = artist.title;

      return (
        <SwipeableItem
          itemId={item.resultId}
          onDelete={() => {
            Keyboard.dismiss();
            handleDelete(item);
          }}
        >
          <Pressable
            style={styles.swipeableCard}
            onPress={() => {
              handleNavigateToArtist(artist.resultId, url);
            }}
          >
            <Image style={styles.image} source={placeholder_artist_image} />
            <Spacer spacing={8} horizontal />
            <View style={{ flex: 1, width: screenWidth - 32 - 40 - 8, paddingRight: 8 }}>
              <Text style={styles.title} numberOfLines={2}>
                {artistName}
              </Text>
            </View>
          </Pressable>
        </SwipeableItem>
      );
    },
    [handleDelete, handleNavigateToEvent],
  );

  const Title = useMemo(
    () => () =>
      (
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={styles.sectionHeader}>{t('Recent searches')}</Text>
          <Spacer spacing={8} />
        </View>
      ),
    [],
  );

  const EmptyState = useMemo(
    () => () =>
      (
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={[styles.title, { lineHeight: 24 }]}>{t('Your search history is empty.')}</Text>
          <Text style={styles.subtitle}>{t('Ready to explore? Start searching for events or venues.')}</Text>
        </View>
      ),
    [],
  );

  const Separator = useMemo(() => () => <Spacer spacing={16} />, []);

  const Footer = useMemo(
    () => () =>
      (
        <>
          <Spacer spacing={24} />
          {recentlySearchedEvents?.length > 1 ? (
            <SecondaryButton
              onPress={() => {
                setRecentlySearchedEvents([]);
                setRecentlySearchedVenues([]);
                setRecentlySearchedArtists([]);
              }}
              label={t('Clear all')}
              outline
              fitContent
            />
          ) : null}
        </>
      ),
    [recentlySearchedEvents],
  );

  const handleScrollBeginDrag = useCallback(() => {
    Keyboard.dismiss();
  }, []);

  const handleTouchStart = useCallback(() => {
    Keyboard.dismiss();
  }, []);

  return (
    <FlatList
      style={{ flex: 1 }}
      keyExtractor={(item) => (typeof item === 'number' ? item?.toString() : item?.resultId?.toString())}
      showsVerticalScrollIndicator={false}
      data={[...filteredEvents, ...recentlySearchedVenues, ...recentlySearchedArtists].slice(0, 30)}
      renderItem={({ item }) =>
        recentlySearchedEvents.includes(item)
          ? renderEventItem({ item })
          : recentlySearchedVenues.some((result) => result.resultId === item.resultId)
          ? renderVenueItem({ item })
          : renderArtistItem({ item })
      }
      ListEmptyComponent={EmptyState}
      ListHeaderComponent={Title}
      ItemSeparatorComponent={Separator}
      ListFooterComponent={Footer}
      keyboardShouldPersistTaps={'handled'}
      keyboardDismissMode="on-drag"
      onScrollBeginDrag={handleScrollBeginDrag}
      onTouchStart={handleTouchStart}
    />
  );
};

const styles = StyleSheet.create({
  sectionHeader: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  image: {
    height: 40,
    width: 40,
    borderRadius: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  date: { color: Theme.colors.purple[500] },
  venue: { flex: 1, color: Theme.colors.grey[900], fontFamily: Theme.fonts.fontFamily.normal },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
  deleteButton: {
    padding: 8,
    borderRadius: 4,
    backgroundColor: Theme.colors.red[500],
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    width: 40,
  },
  deleteBackground: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 100,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 16,
  },
  swipeableCard: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.grey[300],
    paddingHorizontal: 16,
    alignItems: 'center',
  },
});

export default RecentlySearched;
