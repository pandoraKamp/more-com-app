import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View, SectionList, Text, Pressable, Platform } from 'react-native';
import { useT } from '@transifex/react';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';
import { BottomSheetRef } from '@components/BottomSheet';
import { useMutation } from '@tanstack/react-query';

import { useAuthStore, useEventDetailsStore, useUserStore } from '@store';
import useEventStore from '../../store/useEventsStore';
import { useHeartToggle } from '../../hooks/useHeartToggle';
import useSearchAnalytics from '../../hooks/useSearchAnalytics';
import { fetchSearchResults } from '@api';

import Spacer from '@components/Spacer';
import SearchBox from './SearchBox';
import RecentlySearched from './RecentlySearched';
import GenericCard from './GenericCard';
import ArtistItem from './ArtistItem';
import Container from '@components/Container';
import LoginPrompt from '@screens/Home/LoginPrompt';
import SearchScreenSkeleton from './SearchScreenSkeleton';
import LoginPromptArtists from '@screens/Home/LoginPromptArtists';

import { Theme } from '@theme';
import { HomeToastTypes, SearchToastTypes } from '../../constants/toast';
import { COMMON_ROUTES } from '../../constants/routes';
import { Result, SearchResponse } from '../../types/events';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const SearchScreen = () => {
  const t = useT();
  const {
    events,
    favourites,
    recentlySearchedVenues,
    setRecentlySearchedVenues,
    recentlySearchedEvents,
    setRecentlySearchedEvents,
    setRecentlySearchedArtists,
    setSelectedEventGroupCode,
  } = useEventStore();
  const isFocused = useIsFocused();
  const navigation = useNavigation();
  const setSelectedVenueCode = useEventDetailsStore((state) => state.setSelectedVenueCode);
  const inputRef = useRef<TextInput>(null);
  const favsRef = useRef<BottomSheetRef>(null);
  const artistRef = useRef<BottomSheetRef>(null);
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const [filteredEvents, setFilteredEvents] = useState<Result[]>([]);
  const [filteredVenues, setFilteredVenues] = useState<Result[]>([]);
  const [filteredArtists, setFilteredArtists] = useState<Result[]>([]);
  const { selectedLanguage, selectedCountry, setCurrentUrl } = useUserStore();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { trackSearchResults, flushSearch, cancelPendingSearch } = useSearchAnalytics();

  const {
    mutate: search,
    isPending: isLoading,
    isIdle,
  } = useMutation({
    mutationFn: fetchSearchResults,
    onSuccess: (result: SearchResponse, searchedPhrase: string) => {
      setFilteredEvents(result.results?.events ?? []);
      setFilteredVenues(result.results?.venues ?? []);
      setFilteredArtists(result.results?.artists ?? []);
      // Logged once the search settles (or a result is tapped), not on every typing pause
      trackSearchResults(
        searchedPhrase,
        (result.results?.events?.length ?? 0) +
          (result.results?.venues?.length ?? 0) +
          (result.results?.artists?.length ?? 0),
      );
    },
    onError: (error) => {
      Toast.show(SearchToastTypes[TOAST_TYPES.ERROR]);
      setSearchPhrase('');
      setFilteredEvents([]);
      setFilteredVenues([]);
      setFilteredArtists([]);
    },
  });

  // Debounce search: run when user stops typing
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  useEffect(() => {
    if (!searchPhrase || searchPhrase.trim().length === 0) {
      // clear pending timers
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
      cancelPendingSearch();
      setFilteredEvents([]);
      setFilteredVenues([]);
      setFilteredArtists([]);
      return;
    }

    // Clear previous timer
    if (debounceRef.current) clearTimeout(debounceRef.current);

    // Set new timer
    debounceRef.current = setTimeout(() => {
      search(searchPhrase);
      debounceRef.current = null;
    }, 500); // 500ms debounce

    // cleanup
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }
    };
  }, [searchPhrase, search, cancelPendingSearch]);

  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => favsRef.current?.show(),
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
  const handleNavigateToEventOrVenue = useCallback(() => {
    // A tapped result means the search is done: log it now rather than waiting for it to settle
    flushSearch();
    navigation.navigate(COMMON_ROUTES.EVENT_DETAILS);
  }, [flushSearch]);

  useEffect(() => {
    if (isAuthenticated) {
      // Delay hiding on Android to prevent bounce when returning from external browser
      const timeout = setTimeout(
        () => {
          favsRef?.current?.hide();
          artistRef?.current?.hide();
        },
        Platform.OS === 'android' ? 300 : 0,
      );
      return () => clearTimeout(timeout);
    }
  }, [isAuthenticated]);

  // Leaving the screen (tab switch, back) ends the search: log it now
  useEffect(() => {
    if (!isFocused) flushSearch();
  }, [isFocused, flushSearch]);

  useEffect(() => {
    if (isFocused) {
      // Add delay on Android to ensure screen transition is complete
      const timeout = setTimeout(
        () => {
          inputRef.current?.focus();
        },
        Platform.OS === 'android' ? 300 : 100,
      );
      return () => clearTimeout(timeout);
    }
  }, [isFocused]);

  const renderSectionHeader = useMemo(
    () =>
      ({ section }: { section: { title: string; id: string; data: Result[] } }) => {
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
      ({ result }: { result: Result }) => {
        const event = events.byId[result.resultId];
        // If event is not in state, show with placeholder image using search result data
        if (!event) {
          return (
            <GenericCard
              id={result.resultId}
              code={result.code}
              imageUrl={''}
              title={result.title}
              dates={[]}
              venue={result?.description}
              isFavorite={false}
              isLoading={false}
              style={{ width: '100%' }}
              onPress={() => {
                setRecentlySearchedEvents((prev: number[]) =>
                  prev.includes(result.resultId) ? prev : [result.resultId, ...prev],
                );
                setCurrentUrl(`${Config.MINI_SITE_URL}${result.url}`);
                setSelectedEventGroupCode(result.code);
                handleNavigateToEventOrVenue();
              }}
              onHeartPress={onHeartPress}
            />
          );
        }
        return (
          <GenericCard
            id={result.resultId}
            code={result.code}
            imageUrl={event.imageUrl}
            title={event.name}
            dates={event.dates}
            venue={event.venue}
            isFavorite={favourites.ids?.includes(result.resultId)}
            isLoading={false}
            style={{ width: '100%' }}
            onPress={() => {
              setRecentlySearchedEvents((prev: number[]) =>
                prev.includes(result.resultId) ? prev : [result.resultId, ...prev],
              );
              setCurrentUrl(
                `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
                  event.redirectUrl
                }`,
              );
              setSelectedEventGroupCode(result?.code);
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
      ({ result }: { result: Result }) => {
        if (!result) return;

        return (
          <Pressable
            style={styles.venueContainer}
            onPress={() => {
              setRecentlySearchedVenues((prev) =>
                prev.some((v) => v.resultId === result?.resultId) ? prev : [result, ...prev],
              );
              setCurrentUrl(`${Config.MINI_SITE_URL}${result.url}`);
              console.log(result.code)
              setSelectedVenueCode(result.code);
              navigation.navigate(COMMON_ROUTES.EVENT_DETAILS, { isVenue: true });
            }}
          >
            <Text style={styles.title}>{result?.title}</Text>
            <Spacer spacing={4} />
            {result?.description ? (
              <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
                {result?.description}
              </Text>
            ) : null}
          </Pressable>
        );
      },
    [filteredVenues, recentlySearchedVenues],
  );
  const renderArtistItem = useMemo(
    () =>
      ({ result }: { result: Result }) => {
        if (!result) return null;

        return (
          <ArtistItem
            result={result}
            onPress={() => {
              setCurrentUrl(`${Config.MINI_SITE_URL}${result.url}`);
              setRecentlySearchedArtists((prev) =>
                prev.some((v) => v.resultId === result?.resultId) ? prev : [result, ...prev],
              );
              navigation.navigate(COMMON_ROUTES.EVENT_DETAILS, { artistNodeId: result.resultId });
            }}
            onAuthRequired={() => artistRef.current?.show()}
          />
        );
      },
    [
      filteredArtists,
      setCurrentUrl,
      setSelectedEventGroupCode,
      setRecentlySearchedArtists,
      handleNavigateToEventOrVenue,
    ],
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
          <Text style={styles.sectionHeader}>
            {t(`No matches for '`)}
            {searchPhrase}
            {`'`}
          </Text>
        </View>
      );
    },
    [searchPhrase],
  );

  return (
    <Container hasHorizontalPadding={false}>
      <Spacer spacing={24} />
      <View style={{ paddingHorizontal: 16 }}>
        <SearchBox searchPhrase={searchPhrase} setSearchPhrase={setSearchPhrase} ref={inputRef} />
      </View>
      <Spacer spacing={24} />
      <View style={{ flex: 1 }}>
        {!searchPhrase ? (
          <RecentlySearched />
        ) : !isLoading &&
          !isIdle &&
          filteredEvents.length === 0 &&
          filteredVenues.length === 0 &&
          filteredArtists.length === 0 ? (
          <EmptyState />
        ) : searchPhrase && (isLoading || isIdle) ? (
          <SearchScreenSkeleton />
        ) : (
          <SectionList
            contentContainerStyle={{ paddingHorizontal: 16, flexGrow: 1 }}
            style={{ flex: 1 }}
            sections={[
              { id: 'events', title: t('Events'), data: filteredEvents },
              { id: 'venues', title: t('Venues'), data: filteredVenues },
              { id: 'artists', title: t('Artists'), data: filteredArtists },
            ]}
            keyboardShouldPersistTaps={'handled'}
            stickySectionHeadersEnabled={false}
            showsVerticalScrollIndicator={false}
            renderSectionHeader={({ section }) => renderSectionHeader({ section })}
            renderItem={({ item, section }) =>
              section.id === 'events'
                ? renderEventItem({ result: item })
                : section.id === 'venues'
                ? renderVenueItem({ result: item })
                : renderArtistItem({ result: item })
            }
            ItemSeparatorComponent={Separator}
            ListFooterComponent={Footer}
            keyboardDismissMode="on-drag"
          />
        )}
      </View>
      <LoginPrompt ref={favsRef} onDismiss={() => favsRef?.current?.hide()} />
      <LoginPromptArtists ref={artistRef} onDismiss={() => artistRef?.current?.hide()} />
    </Container>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  sectionHeader: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  buttonContainer: {
    borderColor: Theme.colors.grey[500],
    borderWidth: 1,
    borderRadius: 24,
    paddingLeft: 16,
    paddingRight: 12,
    paddingVertical: 8,
  },
});

export default SearchScreen;
