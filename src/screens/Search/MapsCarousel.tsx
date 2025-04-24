import Spacer from '@components/Spacer';
import { useEventStore } from '@store';
import { forwardRef, LegacyRef, useCallback, useMemo } from 'react';
import { Dimensions, FlatList, Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import HomeArtCard from '../Home/HomeArtsCard';

type MapsCarouselProps = {
  isHuaweiDevice: boolean;
  ref: React.RefObject<FlatList>;
  mapRef: React.RefObject<any>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  setSelectedEventId: (id: string) => void;
};

type ViewableItems = {
  item: number;
  index: number;
  key: string;
  isViewable: boolean;
};

const MapsCarousel = forwardRef<LegacyRef<FlatList<string>> | undefined, MapsCarouselProps>((props, ref) => {
  const { mapRef, isHuaweiDevice, isProgrammaticScrollRef, setSelectedEventId } = props;
  const CARD_WIDTH = 0.8 * Dimensions.get('window').width;
  const { venues, events, favorites } = useEventStore();

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewableItems[] }) => {
      if (isProgrammaticScrollRef.current) return;

      if (viewableItems?.length === 0) {
        return;
      }
      const { item } = viewableItems[0];
      const event = events.byId[item];
      const venueId = event.venueIds?.[0];
      const venue = venues.byId[venueId];

      setSelectedEventId(item);

      if (isHuaweiDevice) {
        const location = {
          latitude: venue.latitude,
          longitude: venue.longitude,
        };
        mapRef.current.setCoordinates(location, 14);
        return;
      }

      mapRef.current?.animateToRegion(
        {
          latitude: venue.latitude,
          longitude: venue.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        500,
      );
    },
    [mapRef],
  );

  const renderEventItem = useMemo(
    () =>
      ({ item }: { item: string }) => {
        const event = events.byId[item];

        return (
          <Animated.View entering={FadeIn.duration(300)} exiting={FadeOut.duration(300)}>
            <HomeArtCard
              imageUrl={event.imageUrl}
              title={event.name}
              date={event.date}
              venue={event.venue}
              isFavorite={favorites.includes(item)}
              isLoading={false}
            />
          </Animated.View>
        );
      },
    [events],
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
    <View style={styles.floatingList} pointerEvents="box-none">
      <FlatList
        ref={ref}
        keyExtractor={(item) => item}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        onViewableItemsChanged={onViewableItemsChanged}
        data={events.ids}
        renderItem={renderEventItem}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={HeaderFooter}
        ListFooterComponent={HeaderFooter}
        horizontal
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        getItemLayout={(data, index) => ({
          length: CARD_WIDTH,
          offset: CARD_WIDTH * index + index * 8,
          index,
        })}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  floatingList: {
    position: 'absolute',
    bottom: Platform.OS === 'android' ? 120 : 80,
    left: 0,
    right: 0,
    zIndex: 10,
  },
});

export default MapsCarousel;
