import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';

import { useEventStore } from '@store';
import { useHeartToggle } from '../../../hooks/useHeartToggle';
import type { MappedArtistEventGroup } from '../../../mappings/getArtistDetails';

import HomeCard from '@screens/Home/HomeCard';
import ArtistEventsEmptyState from './ArtistEventsEmptyState';

import { Theme } from '@theme';
import { HomeToastTypes } from '../../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

type Props = {
  eventGroups: MappedArtistEventGroup[];
  onAuthRequired: () => void;
};

/** "Upcoming Events" header with a horizontal row of HomeCards, or an empty state. */
const ArtistUpcomingEvents: React.FC<Props> = ({ eventGroups, onAuthRequired }) => {
  const t = useT();
  const favouriteIds = useEventStore((state) => state.favourites.ids);
  const events = useEventStore((state) => state.events.byId);

  const { onHeartPress } = useHeartToggle({
    onAuthRequired,
    onError: () => Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]),
  });

  return (
    <>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderText}>{t('Upcoming Events')}</Text>
      </View>
      {eventGroups.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.eventsScroll}
          contentContainerStyle={styles.eventsRow}
        >
          {eventGroups.map((eg) => {
            const isFavourite = favouriteIds.some((id) => Number(id) === Number(eg.code));
            return (
              <HomeCard
                key={eg.code}
                id={eg.code}
                onPressHeart={eg.code != null ? onHeartPress : undefined}
                code={events[eg.code]?.code ?? undefined}
                title={eg.title}
                imageUrl={eg.imageUrl ?? undefined}
                customDateLabel={eg.dates}
                venue={eg.venue}
                url={eg.url}
                push
                isFavorite={isFavourite}
              />
            );
          })}
        </ScrollView>
      ) : (
        <ArtistEventsEmptyState />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  sectionHeader: { paddingBottom: 8 },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  // Bleed out of the parent's 16px padding to the screen edges, so cards scroll
  // edge to edge; the content keeps the 16px so the first card stays aligned.
  eventsScroll: { marginHorizontal: -16 },
  eventsRow: { gap: 8, paddingVertical: 8, paddingHorizontal: 16 },
});

export default ArtistUpcomingEvents;
