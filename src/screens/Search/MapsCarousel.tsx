import Spacer from '@components/Spacer';
import HomeArtCard from '@screens/Home/HomeArtsCard';
import { useEventStore } from '@store';
import { forwardRef, useMemo, useRef } from 'react';
import { Dimensions, FlatList, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

type MapsCarouselProps = {
  ref: React.RefObject<FlatList>;
  mapRef: React.RefObject<any>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  setSelectedEventId: (id: string) => void;
};

const MapsCarousel = forwardRef<ElementRef, MapsCarouselProps>((props, ref) => {
  const { mapRef, isProgrammaticScrollRef, setSelectedEventId } = props;
  const CARD_WIDTH = 0.8 * Dimensions.get('window').width;
  const { venues, events, favorites } = useEventStore();

  const onViewRef = useRef(({ viewableItems }) => {
    if (isProgrammaticScrollRef.current) return;

    const firstItem = viewableItems[0]?.item;
    if (!firstItem) return;

    const event = events.byId[firstItem];
    const venueId = event.venueIds?.[0];
    const venue = venues.byId[venueId];

    if (venue && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: venue.latitude,
          longitude: venue.longitude,
          latitudeDelta: 0.005,
          longitudeDelta: 0.005,
        },
        500,
      );
      setSelectedEventId(firstItem);
    }
  });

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
        onViewableItemsChanged={onViewRef.current}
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
    bottom: 80,
    left: 0,
    right: 0,
    zIndex: 10,
  },
});

export default MapsCarousel;
