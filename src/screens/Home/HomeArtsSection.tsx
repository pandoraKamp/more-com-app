import { useCallback, useMemo } from 'react';
import { FlatList, View } from 'react-native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import HomeArtCard from './HomeArtsCard';

type HomeSectionProps = {
  sectionEvents: number[];
  onPressHeart: () => void;
  isLoading: boolean;
};

const HomeArtsSection = (props: HomeSectionProps) => {
  const { sectionEvents, onPressHeart, isLoading } = props;
  const { homeEvents: events, favourites } = useEventStore((state) => ({
    homeEvents: state.homeEvents,
    favourites: state.favourites,
  }));
  const { selectedLanguage, selectedCountry } = useUserStore();

  const columns = useMemo(() => {
    const chunkSize = 3;
    const numChunks = Math.ceil(sectionEvents.length / chunkSize);

    return Array.from({ length: numChunks }, (_, i) => sectionEvents.slice(i * chunkSize, i * chunkSize + chunkSize));
  }, [sectionEvents]);

  const skeletonColumns = useMemo(() => {
    const placeholders = Array.from({ length: 6 }, (_, i) => `skeleton-${i}`);
    const chunkSize = 3;
    return Array.from({ length: 2 }, (_, i) => placeholders.slice(i * chunkSize, i * chunkSize + chunkSize));
  }, [isLoading]);

  const renderColumn = useCallback(
    ({ item }: { item: number[] }) => {
      return (
        <View>
          {item.map((eventId, index) => {
            const event = events.byId[eventId];
            const isFirst = index === 0;
            const isLast = index === item.length - 1;
            return (
              <View key={eventId} style={{ marginTop: isFirst ? 0 : 4, marginBottom: isLast ? 0 : 4 }}>
                <HomeArtCard
                  id={eventId}
                  imageUrl={event?.imageUrl}
                  title={event?.name}
                  dates={event?.dates}
                  venue={event?.venue}
                  isFavorite={favourites.ids?.includes(eventId)}
                  onPressHeart={onPressHeart}
                  isLoading={isLoading}
                  url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
                    event?.redirectUrl
                  }`}
                />
              </View>
            );
          })}
        </View>
      );
    },
    [events.byId, favourites, isLoading, selectedLanguage, selectedCountry, onPressHeart],
  );

  const Separator = useMemo(
    () => () => {
      return <Spacer spacing={8} horizontal />;
    },
    [],
  );

  const HeaderFooter = useMemo(
    () => () => {
      return <Spacer spacing={16} horizontal />;
    },
    [],
  );

  return (
    <FlatList
      data={isLoading ? skeletonColumns : columns}
      renderItem={renderColumn}
      keyExtractor={(_, index) => index.toString()}
      horizontal
      showsHorizontalScrollIndicator={false}
      ItemSeparatorComponent={Separator}
      ListFooterComponent={HeaderFooter}
      ListHeaderComponent={HeaderFooter}
    />
  );
};

export default HomeArtsSection;
