import Config from 'react-native-config';
import { Dimensions, FlatList, Platform, StyleSheet, View } from 'react-native';
import React, { Dispatch, SetStateAction, useCallback, useEffect, useMemo, useRef } from 'react';
import Carousel from 'react-native-reanimated-carousel';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';

import { useAuthStore, useEventStore, useUserStore } from '@store';
import { useHeartToggle } from '../../hooks/useHeartToggle';

import MapCard from './MapCard';
import LoginPrompt from '@screens/Home/LoginPrompt';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

import { HomeToastTypes } from '../../constants/toast';

type MapsCarouselProps = {
  selectedEventId: number | null;
  visibleEvents: number[];
  isHuaweiDevice: boolean;
  mapRef: React.RefObject<any>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  isUserSwipingRef?: React.MutableRefObject<boolean>;
  setSelectedEventId: Dispatch<SetStateAction<number | null>>;
};

const MapsCarousel = (props: MapsCarouselProps) => {
  const { visibleEvents, selectedEventId, setSelectedEventId, isUserSwipingRef: externalIsUserSwipingRef } = props;
  const { events, favourites } = useEventStore();
  const { fontScale } = useUserStore();
  const { bottom } = useSafeAreaInsets();
  const SCREEN_WIDTH = Dimensions.get('window').width;

  // Spacing configuration
  const CARD_SPACING = 8;
  const CARD_WIDTH = SCREEN_WIDTH * 0.8;
  const PAGE_WIDTH = CARD_WIDTH + CARD_SPACING;
  const ref = useRef(null);
  const favsRef = useRef<ActionSheetRef>(null);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const CAROUSEL_HEIGHT = useMemo(() => (Platform.OS === 'android' ? 120 : 110), [Platform]);
  const flatListRef = useRef<FlatList>(null);
  const { onHeartPress } = useHeartToggle({
    onAuthRequired: () => favsRef.current?.show(),
    onError: () => {
      Toast.show(HomeToastTypes[TOAST_TYPES.ERROR]);
    },
  });
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  useEffect(() => {
    if (isAuthenticated) {
      favsRef?.current?.hide();
    }
  }, [isAuthenticated]);
  
  // In the effect that does programmatic scrolls:
  useEffect(() => {
    if (isUserSwipingRef.current) {
      return;
    }

    const index = visibleEvents.indexOf(selectedEventId ?? -1);

    if (index !== -1) {
      // Mark that we're doing a programmatic scroll
      isProgrammaticScrollingRef.current = true;

      ref.current?.scrollTo({ index, animated: false });
      // For FlatList, scroll to the correct offset
      flatListRef.current?.scrollToOffset?.({
        offset: PAGE_WIDTH * index,
        animated: false,
      });

      // Clear the flag after a short delay
      setTimeout(() => {
        isProgrammaticScrollingRef.current = false;
      }, 100);
    }
  }, [selectedEventId, visibleEvents, PAGE_WIDTH]);

  const onSnapToItem = useCallback(
    (index: number) => {
      // Skip if this snap was caused by programmatic scroll
      if (isProgrammaticScrollingRef.current) {
        return;
      }

      // Only update selection once we've fully settled (user-initiated snap)
      const eventId = visibleEvents[index];
      if (eventId !== selectedEventId) {
        setSelectedEventId(eventId);
      }
    },
    [visibleEvents, selectedEventId, setSelectedEventId],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: number; index: number }) => {
      const event = events.byId[item];
      return (
        <View style={{ width: PAGE_WIDTH, paddingRight: CARD_SPACING, paddingLeft: CARD_SPACING }}>
          <MapCard
            id={item}
            style={{ width: CARD_WIDTH }}
            imageUrl={event?.imageUrl}
            title={event?.name}
            dates={event?.dates}
            venue={event?.venue}
            isFavorite={favourites.ids?.includes(item)}
            isLoading={false}
            url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${event?.redirectUrl}`}
            onHeartPress={onHeartPress}
          />
        </View>
      );
    },
    [events.byId, favourites, selectedCountry, selectedLanguage?.code, CARD_WIDTH, PAGE_WIDTH, CARD_SPACING],
  );

  const renderSingleItem = ({ item }: { item: number }) => {
    const event = events.byId[item];
    return (
      <MapCard
        imageUrl={event.imageUrl}
        title={event.name}
        dates={event.dates}
        venue={event.venue}
        isFavorite={favourites.ids?.includes(item)}
        isLoading={false}
        style={[{ width: SCREEN_WIDTH - 32 }, { marginHorizontal: 16 }]}
        url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${event.redirectUrl}`}
        onHeartPress={onHeartPress}
      />
    );
  };

  const modeConfig = React.useMemo(
    () => ({
      parallaxScrollingOffset: 70,
      parallaxScrollingScale: 1,
      parallaxAdjacentItemScale: 1,
    }),
    [],
  );

  const localIsUserSwipingRef = useRef(false);
  // Use external ref if provided, otherwise use local ref
  const swipingRef = externalIsUserSwipingRef || localIsUserSwipingRef;
  // Keep the original name for backward compatibility
  const isUserSwipingRef = swipingRef;
  let swipeIdleTimer: ReturnType<typeof setTimeout> | null = null;
  const isProgrammaticScrollingRef = useRef(false);

  // Mark "swiping" whenever progress changes; clear a moment after it stops.
  const onProgressChange = useCallback((_offsetProgress: number, _absoluteProgress: number) => {
    swipingRef.current = true;
    if (swipeIdleTimer) clearTimeout(swipeIdleTimer);
    swipeIdleTimer = setTimeout(() => {
      swipingRef.current = false;
    }, 600); // Extended to 600ms to cover the 500ms adjustment debounce
  }, [swipingRef]);

  return (
    <View style={[styles.floatingList, { height: CAROUSEL_HEIGHT, bottom: bottom + 40 }]} pointerEvents="box-none">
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
            pagingEnabled={false}
            snapToInterval={PAGE_WIDTH}
            decelerationRate="fast"
            getItemLayout={(_, index) => ({
              length: PAGE_WIDTH,
              offset: PAGE_WIDTH * index,
              index,
            })}
            onMomentumScrollEnd={(e) => {
              // Skip if this was a programmatic scroll
              if (isProgrammaticScrollingRef.current) {
                return;
              }

              const index = Math.round(e.nativeEvent.contentOffset.x / PAGE_WIDTH);
              const eventId = visibleEvents[index];
              if (eventId !== selectedEventId) {
                setSelectedEventId(eventId);
              }
            }}
          />
      ) : (
        <Carousel
          ref={ref}
          vertical={false}
          loop={visibleEvents.length > 2}
          autoPlay={false}
          data={visibleEvents}
          width={PAGE_WIDTH}
          height={CAROUSEL_HEIGHT}
          style={{
            width: SCREEN_WIDTH,
          }}
          pagingEnabled={true}
          modeConfig={modeConfig}
          windowSize={5}
          onSnapToItem={onSnapToItem}
          renderItem={renderItem}
          onProgressChange={onProgressChange}
        />
      )}
      <LoginPrompt ref={favsRef} onDismiss={() => favsRef?.current?.hide()} />
    </View>
  );
};

const styles = StyleSheet.create({
  floatingList: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 10,
  },
  cardItem: {
    height: 110,
    marginHorizontal: 8,
  },
});

export default MapsCarousel;
