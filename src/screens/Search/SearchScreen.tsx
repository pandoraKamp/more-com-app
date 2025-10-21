import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View, SectionList, Text, Pressable } from 'react-native';
import { useT } from '@transifex/react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';
import { ActionSheetRef } from 'react-native-actions-sheet';

import { useAuthStore, useUserStore } from '@store';
import useEventStore from '../../store/useEventsStore';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import { normalizeString, toEnglish, toGreek } from '@utils/searchUtils';

import Spacer from '@components/Spacer';
import SearchBox from './SearchBox';
import RecentlySearched from './RecentlySearched';
import GenericCard from './GenericCard';
import Container from '@components/Container';
import LoginPrompt from '@screens/Home/LoginPrompt';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

import { Theme } from '@theme';
import { HomeToastTypes } from '../../constants/toast';

const SearchScreen = () => {
  const t = useT();
  const {
    events,
    venues,
    favourites,
    recentlySearchedVenues,
    setRecentlySearchedVenues,
    recentlySearchedEvents,
    setRecentlySearchedEvents,
  } = useEventStore();
  const isFocused = useIsFocused();
  const navigation = useNavigation();
  const inputRef = useRef<TextInput>(null);
  const favsRef = useRef<ActionSheetRef>(null);
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const [filteredEvents, setFilteredEvents] = useState(events.ids);
  const [filteredVenues, setFilteredVenues] = useState(venues.ids);
  const { selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => favsRef.current?.show(),
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
  const handleNavigateToEventOrVenue = useCallback(() => {
    navigation.navigate('EventDetails');
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      favsRef?.current?.hide();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isFocused) {
      // Add delay on Android to ensure screen transition is complete
      const timeout = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [isFocused]);

  useEffect(() => {
    if (!searchPhrase || searchPhrase.trim() === '') {
      setFilteredEvents(events.ids);
      setFilteredVenues(venues.ids);
      return;
    }
    const normalizedPhrase = normalizeString(searchPhrase);
    const translatedPhrase = normalizeString(toGreek(searchPhrase));
    const englishPhrase = normalizeString(toEnglish(searchPhrase));

    setFilteredEvents(
      events.ids.filter(
        (id) =>
          normalizeString(events.byId[id]?.name).includes(normalizedPhrase) ||
          normalizeString(events.byId[id]?.name).includes(translatedPhrase) ||
          normalizeString(events.byId[id]?.name).includes(englishPhrase) ||
          normalizeString(events.byId[id]?.venue).includes(normalizedPhrase) ||
          normalizeString(events.byId[id]?.venue).includes(translatedPhrase) ||
          normalizeString(events.byId[id]?.venue).includes(englishPhrase),
      ),
    );
    setFilteredVenues(
      venues.ids.filter(
        (id) =>
          normalizeString(venues.byId[id]?.venueUrl && venues.byId[id]?.name)?.includes(normalizedPhrase) ||
          normalizeString(venues.byId[id]?.venueUrl && venues.byId[id]?.name)?.includes(translatedPhrase) ||
          normalizeString(venues.byId[id]?.venueUrl && venues.byId[id]?.name)?.includes(englishPhrase) ||
          normalizeString(venues.byId[id]?.venueUrl && venues.byId[id]?.city)?.includes(normalizedPhrase) ||
          normalizeString(venues.byId[id]?.venueUrl && venues.byId[id]?.city)?.includes(translatedPhrase) ||
          normalizeString(venues.byId[id]?.venueUrl && venues.byId[id]?.city)?.includes(englishPhrase),
      ),
    );
  }, [searchPhrase, events, venues]);

  const renderSectionHeader = useMemo(
    () =>
      ({ section }: { section: { title: string; id: string; data: string[] } }) => {
        if (!section.data || section.data.length === 0) return null;

        return section.id === 'events' ? (
          <Text style={styles.sectionHeader}>{section.title}</Text>
        ) : (
          <>
            {filteredEvents.length > 0 ? <Spacer spacing={24} /> : null}
            <Text style={styles.sectionHeader}>{section.title}</Text>
          </>
        );
      },
    [filteredEvents],
  );

  const renderEventItem = useMemo(
    () =>
      ({ id }: { id: string }) => {
        const event = events.byId[id];
        return (
          <GenericCard
            id={id}
            imageUrl={event.imageUrl}
            title={event.name}
            dates={event.dates}
            venue={event.venue}
            isFavorite={favourites.ids?.includes(id)}
            isLoading={false}
            style={{ width: '100%' }}
            onPress={() => {
              setRecentlySearchedEvents((prev) => (prev.includes(id) ? prev : [id, ...prev]));
              setCurrentUrl(
                `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
                  event.redirectUrl
                }`,
              );
              handleNavigateToEventOrVenue();
            }}
            onHeartPress={onHeartPress}
          />
        );
      },
    [filteredEvents, events, recentlySearchedEvents, favourites],
  );

  const renderVenueItem = useMemo(
    () =>
      ({ id }: { id: string }) => {
        const venue = venues.byId[id];
        return (
          <Pressable
            style={styles.venueContainer}
            onPress={() => {
              setRecentlySearchedVenues((prev) => (prev.includes(id) ? prev : [...prev, id]));
              setCurrentUrl(
                `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${venue.venueUrl}`,
              );
              handleNavigateToEventOrVenue(venue.venueUrl);
            }}
          >
            <Text style={styles.title}>{venue?.name}</Text>
            <Spacer spacing={4} />
            {venue?.city ? (
              <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
                {venue?.city}, {venue?.area}
              </Text>
            ) : null}
          </Pressable>
        );
      },
    [venues, filteredVenues, recentlySearchedVenues],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} />;
    },
    [],
  );

  const Footer = useMemo(
    () => () => {
      return <Spacer spacing={100} />;
    },
    [],
  );

  const EmptyState = useMemo(
    () => () => {
      return (
        <View style={{ paddingHorizontal: 16 }}>
          <Text style={styles.sectionHeader}>{t(`No matches for '${searchPhrase}'`)}</Text>
        </View>
      );
    },
    [searchPhrase],
  );

  return (
    <Container hasHorizontalPadding={false}>
      <View style={{ paddingHorizontal: 16 }}>
        <SearchBox searchPhrase={searchPhrase} setSearchPhrase={setSearchPhrase} ref={inputRef} />
      </View>
      <Spacer spacing={24} />
      <View style={{ flex: 1 }}>
        {!searchPhrase ? (
          <RecentlySearched />
        ) : filteredEvents.length === 0 && filteredVenues.length === 0 ? (
          <EmptyState />
        ) : (
          <SectionList
            contentContainerStyle={{ paddingHorizontal: 16 }}
            sections={[
              { id: 'events', title: t('Events'), data: filteredEvents },
              { id: 'venues', title: t('Venues'), data: filteredVenues },
            ]}
            keyboardShouldPersistTaps={'handled'}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            renderSectionHeader={({ section }) => renderSectionHeader({ section })}
            renderItem={({ item, section }) =>
              section.id === 'events' ? renderEventItem({ id: item }) : renderVenueItem({ id: item })
            }
            ItemSeparatorComponent={Separator}
            ListFooterComponent={Footer}
            keyboardDismissMode="on-drag"
          />
        )}
      </View>
      <LoginPrompt ref={favsRef} onDismiss={() => favsRef?.current?.hide()} />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  sectionHeader: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 24,
    color: Theme.colors.darkBlue[900],
    marginBottom: 8,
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
  venue: { flex: 1, color: Theme.colors.grey[900] },
  caption: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
    lineHeight: 16,
  },
  venueContainer: {
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between',
  },
});

export default SearchScreen;
