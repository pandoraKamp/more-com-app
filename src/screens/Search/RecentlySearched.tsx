import { useCallback, useMemo, useRef } from 'react';
import { Dimensions, FlatList, Image, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import { Swipeable } from 'react-native-gesture-handler';
import { useNavigation } from '@react-navigation/native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';
import { getEventDate } from '../../mappings/getEvents';

import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

const RecentlySearched = () => {
  const t = useT();
  const swipeRef = useRef();
  const {
    events,
    venues,
    recentlySearchedEvents,
    recentlySearchedVenues,
    setRecentlySearchedVenues,
    setRecentlySearchedEvents,
  } = useEventStore();
  const { width: screenWidth } = Dimensions.get('window');
  const placeholderImage = require('../../../assets/images/placeholder.png');
  const navigation = useNavigation();
  const { selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const filteredEvents = useMemo(
    () => recentlySearchedEvents.filter((eventId: string) => events.ids.includes(eventId)),
    [recentlySearchedEvents, events],
  );

  const handleNavigateToEventOrVenue = useCallback(
    (url: string) => {
      setCurrentUrl(`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${url}`);
      navigation.navigate('EventDetails');
    },
    [selectedCountry, selectedLanguage],
  );

  const renderRightAction = useMemo(
    () => (item: number) =>
      (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => {
            swipeRef?.current?.close();
            recentlySearchedEvents.includes(item)
              ? setRecentlySearchedEvents((prev) => prev.filter((eventId) => eventId !== item))
              : setRecentlySearchedVenues((prev) => prev.filter((venueId) => venueId !== item));
          }}
        >
          <MoreIcons name={'bin'} color={Theme.colors.white} size={24} />
        </TouchableOpacity>
      ),
    [recentlySearchedEvents],
  );

  const renderEventItem = useMemo(
    () =>
      ({ item }: { item: number }) => {
        const event = events.byId[item];
        const url = event.redirectUrl;
        const venue = event?.venue;
        const date = getEventDate(event.dates);
        return (
          <Swipeable ref={swipeRef} renderRightActions={() => renderRightAction(item)}>
            <Pressable style={styles.swipeableCard} onPress={() => handleNavigateToEventOrVenue(url)}>
              <FastImage source={{ uri: event?.imageUrl }} style={styles.image} defaultSource={placeholderImage} />
              <Spacer spacing={8} horizontal />
              <View>
                <View style={{ flex: 1, width: screenWidth - 32 - 40 - 8, paddingRight: 8 }}>
                  <Text style={styles.title} numberOfLines={2}>
                    {event?.name}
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
              </View>
            </Pressable>
          </Swipeable>
        );
      },
    [events],
  );

  const renderVenueItem = useMemo(
    () =>
      ({ item }: { item: number }) => {
        const venue = venues.byId[item];
        if (!venue) return;
        const url = venue?.venueUrl;
        return (
          <Swipeable ref={swipeRef} renderRightActions={() => renderRightAction(item)}>
            <Pressable
              style={styles.swipeableCard}
              onPress={() => {
                handleNavigateToEventOrVenue(url);
              }}
            >
              <Image style={styles.image} source={placeholderImage} />
              <Spacer spacing={8} horizontal />
              <View>
                <View style={{ flex: 1, width: screenWidth - 32 - 40 - 8, paddingRight: 8 }}>
                  <Text style={styles.title} numberOfLines={2}>
                    {venue?.name}
                  </Text>
                  <View style={{ flexGrow: 1 }} />
                  {venue?.city ? (
                    <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
                      {venue?.city}, {venue?.area}
                    </Text>
                  ) : null}
                </View>
              </View>
            </Pressable>
          </Swipeable>
        );
      },
    [venues],
  );

  const Title = useMemo(
    () => () =>
      (
        <>
          <Text style={styles.sectionHeader}>{t('Recent searches')}</Text>
          <Spacer spacing={8} />
        </>
      ),
    [],
  );

  const EmptyState = useMemo(
    () => () =>
      (
        <>
          <Text style={[styles.title, { lineHeight: 24 }]}>{t('Your search history is empty.')}</Text>
          <Text style={styles.subtitle}>{t('Ready to explore? Start searching for events or venues.')}</Text>
        </>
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
            <TouchableOpacity
              style={styles.clearAllContainer}
              onPress={() => {
                setRecentlySearchedEvents([]);
                setRecentlySearchedVenues([]);
              }}
            >
              <Text style={styles.clearAllText}>{t('Clear all')}</Text>
            </TouchableOpacity>
          ) : null}
        </>
      ),
    [recentlySearchedEvents],
  );
  return (
    <FlatList
      style={{ flex: 1 }}
      keyExtractor={(item) => item?.toString()}
      showsVerticalScrollIndicator={false}
      data={[...filteredEvents, ...recentlySearchedVenues].slice(0, 30)}
      renderItem={({ item }) =>
        recentlySearchedEvents.includes(item) ? renderEventItem({ item }) : renderVenueItem({ item })
      }
      ListEmptyComponent={EmptyState}
      ListHeaderComponent={Title}
      ItemSeparatorComponent={Separator}
      ListFooterComponent={Footer}
      keyboardShouldPersistTaps={'handled'}
    />
  );
};

const styles = StyleSheet.create({
  sectionHeader: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 18,
    color: Theme.colors.darkBlue[900],
  },
  image: {
    height: 40,
    width: 40,
    borderRadius: 4,
  },
  row: { flexDirection: 'row', alignItems: 'center' },
  date: { color: Theme.colors.purple[500] },
  venue: { flex: 1, color: Theme.colors.grey[900] },
  caption: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
  clearAllContainer: {
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: Theme.colors.purple[500],
    alignSelf: 'center',
  },
  clearAllText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
    color: Theme.colors.purple[500],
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
  swipeableCard: { flexDirection: 'row', backgroundColor: Theme.colors.grey[300] },
});

export default RecentlySearched;
