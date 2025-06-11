import React, { Dispatch, SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, FlatList, Platform, StyleSheet, View } from 'react-native';
import Carousel from 'react-native-reanimated-carousel';

import { useEventStore, useUserStore } from '@store';

import HomeArtCard from '../Home/HomeArtsCard';

type MapsCarouselProps = {
  selectedEventId: number | null;
  visibleEvents: number[];
  isHuaweiDevice: boolean;
  mapRef: React.RefObject<any>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  setSelectedEventId: Dispatch<SetStateAction<number | null>>;
};

const MapsCarousel = (props: MapsCarouselProps) => {
  const { visibleEvents, mapRef, selectedEventId, setSelectedEventId } = props;
  const { venues, events, favorites } = useEventStore();
  const SCREEN_WIDTH = Dimensions.get('window').width;
  const CARD_WIDTH = SCREEN_WIDTH * 0.8;
  const ref = useRef(null);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const CAROUSEL_HEIGHT = useMemo(() => (Platform.OS === 'android' ? 120 : 80), [Platform]);
  const flatListRef = useRef<FlatList>(null);
  const [showEvents, setShowEvents] = useState(true);

  useEffect(() => {
    console.log(selectedEventId);
    setShowEvents(visibleEvents.includes(selectedEventId));
  }, [selectedEventId, visibleEvents]);

  useEffect(() => {
    const index = visibleEvents.findIndex((id) => id === selectedEventId);
    if (index !== -1) {
      setTimeout(() => ref?.current?.scrollTo({ index, animated: false }), 0);
      flatListRef.current?.scrollToIndex({ index, animated: false });
    }
  }, [selectedEventId, visibleEvents]);

  const onSnapToItem = useCallback(
    (index: number) => {
      const eventId = visibleEvents[index];
      setSelectedEventId(eventId);
    },
    [visibleEvents, events, venues, mapRef],
  );

  const renderItem = ({ item }: { item: number }) => {
    const event = events.byId[item];
    return (
      <View style={{ height: 80 }}>
        <HomeArtCard
          imageUrl={event.imageUrl}
          title={event.name}
          date={event.date}
          venue={event.venue}
          isFavorite={favorites.includes(item)}
          isLoading={false}
          style={[{ width: CARD_WIDTH }, styles.cardItem]}
          url={`https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/${event.redirectUrl}`}
        />
      </View>
    );
  };

  const renderSingleItem = ({ item }: { item: number }) => {
    const event = events.byId[item];
    return (
      <View style={{ height: 80 }}>
        <HomeArtCard
          imageUrl={event.imageUrl}
          title={event.name}
          date={event.date}
          venue={event.venue}
          isFavorite={favorites.includes(item)}
          isLoading={false}
          style={[{ width: SCREEN_WIDTH - 32 }, { marginHorizontal: 16 }]}
          url={`https://www.more.com/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}/${event.redirectUrl}`}
        />
      </View>
    );
  };

  return showEvents ? (
    <View style={[styles.floatingList, { height: CAROUSEL_HEIGHT }]} pointerEvents="box-none">
      {visibleEvents.length === 1 ? (
        renderSingleItem({ item: visibleEvents[0] })
      ) : visibleEvents.length === 2 ? (
        <FlatList
          ref={flatListRef}
          data={visibleEvents}
          keyExtractor={(item) => item.toString()}
          renderItem={renderItem}
          horizontal
          showsHorizontalScrollIndicator={false}
          pagingEnabled
          snapToAlignment="center"
          decelerationRate="fast"
          getItemLayout={(_, index) => ({
            length: CARD_WIDTH,
            offset: CARD_WIDTH * index,
            index,
          })}
          onMomentumScrollEnd={(e) => {
            const index = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
            const eventId = visibleEvents[index];
            if (eventId !== selectedEventId) {
              setSelectedEventId(eventId);
            }
          }}
        />
      ) : (
        <Carousel
          ref={ref}
          keyExtractor={(item: string) => item}
          vertical={false}
          loop={visibleEvents.length > 2}
          autoPlay={false}
          data={visibleEvents}
          width={SCREEN_WIDTH}
          mode="parallax"
          pagingEnabled={true}
          modeConfig={{
            parallaxScrollingOffset: 70,
            parallaxScrollingScale: 1,
            parallaxAdjacentItemScale: 1,
          }}
          panGestureHandlerProps={{ activeOffsetX: [-10, 10] }}
          height={CAROUSEL_HEIGHT}
          onSnapToItem={onSnapToItem}
          renderItem={renderItem}
        />
      )}
    </View>
  ) : null;
};

const styles = StyleSheet.create({
  floatingList: {
    position: 'absolute',
    bottom: 80,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  cardItem: {
    height: 80,
    marginHorizontal: 8,
  },
});

export default MapsCarousel;
