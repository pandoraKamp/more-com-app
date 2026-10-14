import { useCallback, useMemo, useRef } from 'react';
import { FlatList, View, ViewToken } from 'react-native';
import Config from 'react-native-config';

import { useEventStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import GenericCard from '@screens/Search/GenericCard';
import { logBannerView, logBannerClick } from '../../helpers/analyticsHelper';

type HomeSectionProps = {
  sectionEvents: number[];
  onPressHeart: () => void;
  isLoading: boolean;
  sectionName: string;
};

const HomeArtsSection = (props: HomeSectionProps) => {
  const { sectionEvents, onPressHeart, isLoading, sectionName } = props;
  const { selectedLanguage, selectedCountry } = useUserStore();
  const { homeEvents, favourites } = useEventStore.getState();
  const eventsById = homeEvents.byId as any;
  const viewedItemsRef = useRef<Set<string>>(new Set());

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      viewableItems.forEach((item) => {
        // For columns, we need to track each event within the column
        const columnIndex = item.index ?? 0;
        const columnData = item.item as number[];
        if (Array.isArray(columnData) && item.isViewable) {
          columnData.forEach((eventId, indexInColumn) => {
            const itemKey = String(eventId);
            if (!viewedItemsRef.current.has(itemKey)) {
              viewedItemsRef.current.add(itemKey);
              const position = columnIndex * 3 + indexInColumn;
              const event = eventsById[eventId];
              const eventTitle = event?.name || '';
              logBannerView(eventTitle, sectionName, position);
            }
          });
        }
      });
    },
    [sectionName, eventsById],
  );

  const viewabilityConfigRef = useRef({
    itemVisiblePercentThreshold: 50,
    minimumViewTime: 500,
  });

  const handleBannerClick = useCallback(
    (eventTitle: string, url: string) => {
      logBannerClick(eventTitle, sectionName, url);
    },
    [sectionName],
  );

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
            const event = eventsById[eventId];
            const isFav = favourites.ids?.some((id: number) => id?.toString() === eventId.toString());
            const isFirst = index === 0;
            const isLast = index === item.length - 1;
            const url = `${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
              event?.redirectUrl
            }`;
            
            return (
              <View key={eventId} style={{ marginTop: isFirst ? 0 : 4, marginBottom: isLast ? 0 : 4 }}>
                <GenericCard
                  id={eventId}
                  code={event?.code}
                  imageUrl={event?.mobileImageUrl}
                  title={event?.name}
                  dates={event?.dates}
                  venue={event?.venue}
                  isFavorite={isFav}
                  onHeartPress={onPressHeart}
                  isLoading={isLoading}
                  url={url}
                  onBannerClick={handleBannerClick}
                  customDateLabel={event?.customDateLabel}
                />
              </View>
            );
          })}
        </View>
      );
    },
    [onPressHeart, isLoading, selectedCountry, selectedLanguage, favourites, handleBannerClick],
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
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfigRef.current}
        contentContainerStyle={{ paddingVertical: 8 }}
      />
      <Spacer spacing={16} />
    </>
  );
};

export default HomeArtsSection;
