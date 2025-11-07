import { useCallback, useMemo } from 'react';
import { FlatList, View } from 'react-native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import GenericCard from '@screens/Search/GenericCard';

type HomeSectionProps = {
  sectionEvents: number[];
  onPressHeart: () => void;
  isLoading: boolean;
};

const HomeArtsSection = (props: HomeSectionProps) => {
  const { sectionEvents, onPressHeart, isLoading } = props;
  const { selectedLanguage, selectedCountry } = useUserStore();
  const { homeEvents, favourites } = useEventStore.getState();

  const columns = useMemo(() => {
    const chunkSize = 3;
    const numChunks = Math.ceil(sectionEvents.slice(0, 9).length / chunkSize);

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
            // Get fresh state inside render to avoid stale closures
            const event = homeEvents.byId[eventId];
            const isFav = favourites.ids?.some((id: number) => id?.toString() === eventId.toString());
            const isFirst = index === 0;
            const isLast = index === item.length - 1;
            return (
              <View key={eventId} style={{ marginTop: isFirst ? 0 : 4, marginBottom: isLast ? 0 : 4 }}>
                <GenericCard
                  id={eventId}
                  imageUrl={event?.mobileImageUrl}
                  title={event?.name}
                  dates={event?.dates}
                  venue={event?.venue}
                  isFavorite={isFav}
                  onHeartPress={onPressHeart}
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
    [onPressHeart, isLoading, selectedCountry, selectedLanguage, favourites],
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
    <>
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
      <Spacer spacing={24} />
    </>
  );
};

export default HomeArtsSection;
