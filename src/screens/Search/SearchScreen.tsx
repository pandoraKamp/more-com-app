import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, TextInput, View, Platform, SafeAreaView, SectionList, Text, Pressable } from 'react-native';
import { useT } from '@transifex/react';
import { useIsFocused, useNavigation } from '@react-navigation/native';

import useEventStore from '../../store/useEventsStore';

import Spacer from '@components/Spacer';
import IconButton from '@components/buttons/IconButton';
import RecentlySearched from './RecentlySearched';
import HomeArtCard from '@screens/Home/HomeArtsCard';

import { Theme } from '@theme';

const SearchScreen = () => {
  const t = useT();
  const navigation = useNavigation();
  const { events, venues, favorites, setRecentlySearchedVenues, setRecentlySearchedEvents } = useEventStore();
  const isFocused = useIsFocused();
  const inputRef = useRef<TextInput>(null);
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const [filteredEvents, setFilteredEvents] = useState(events.ids);
  const [filteredVenues, setFilteredVenues] = useState(venues.ids);

  useEffect(() => {
    inputRef?.current?.focus();
  }, [isFocused]);

  useEffect(() => {
    if (!searchPhrase || searchPhrase.trim() === '') {
      setFilteredEvents(events.ids);
      setFilteredVenues(venues.ids);
      return;
    }
    const lowercased = searchPhrase.toLowerCase();
    setFilteredEvents(events.ids.filter((id) => events.byId[id]?.name?.toLowerCase().includes(lowercased)));
    setFilteredVenues(venues.ids.filter((id) => venues.byId[id]?.name?.toLowerCase().includes(lowercased)));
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
        console.log({ id });
        return (
          <HomeArtCard
            imageUrl={event.imageUrl}
            title={event.name}
            date={event.date}
            venue={event.venue}
            isFavorite={favorites.includes(id)}
            isLoading={false}
            style={{ width: '100%' }}
          />
        );
      },
    [filteredEvents, events],
  );

  const renderVenueItem = useMemo(
    () =>
      ({ id }: { id: string }) => {
        const venue = venues.byId[id];
        return (
          <Pressable
            style={{
              backgroundColor: Theme.colors.white,
              borderRadius: 8,
              padding: 8,
              justifyContent: 'space-between',
            }}
          >
            <Text style={styles.title}>{venue?.name}</Text>
            <Text style={[styles.caption, styles.venue]} numberOfLines={1}>
              {venue?.city}, {venue?.area}
            </Text>
          </Pressable>
        );
      },
    [venues, filteredVenues],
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
      return <Text style={styles.sectionHeader}>{t(`No matches for '${searchPhrase}'`)}</Text>;
    },
    [searchPhrase],
  );

  return (
    <SafeAreaView style={styles.container}>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <IconButton
          size={24}
          name={'chevron-left'}
          color={Theme.colors.darkBlue[900]}
          onPress={() => navigation.goBack()}
        />
        <Spacer spacing={12} horizontal />
        <View style={styles.inputContainer}>
          <IconButton name="search" size={24} color={Theme.colors.darkBlue[900]} />
          {Platform.OS === 'ios' ? <Spacer spacing={4} horizontal /> : null}
          <TextInput
            ref={inputRef}
            style={styles.input}
            placeholder={t('Search anything ')}
            placeholderTextColor={Theme.colors.darkBlue[300]}
            onChangeText={(term: string) => {
              setSearchPhrase(term);
            }}
          />
        </View>
      </View>
      <Spacer spacing={24} />
      <View style={{ paddingHorizontal: 16 }}>
        {!searchPhrase ? (
          <RecentlySearched />
        ) : filteredEvents.length === 0 && filteredVenues.length === 0 ? (
          <EmptyState />
        ) : (
          <SectionList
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
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300] },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
  inputContainer: {
    backgroundColor: Theme.colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    borderColor: Theme.colors.darkBlue[300],
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 4,
    height: 32,
    width: '90%',
  },
  input: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    paddingVertical: 0,
  },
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
  venue: { flex: 1, color: Theme.colors.grey[900] },
  caption: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    includeFontPadding: false,
  },
});

export default SearchScreen;
