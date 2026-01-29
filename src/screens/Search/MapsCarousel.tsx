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
  const {
    visibleEvents: visibleEventsProp,
    selectedEventId,
    setSelectedEventId,
    isUserSwipingRef: externalIsUserSwipingRef,
  } = props;
  const { events, favourites } = useEventStore();
  const { fontScale } = useUserStore();
  const { bottom } = useSafeAreaInsets();
  const SCREEN_WIDTH = Dimensions.get('window').width;

  // Memoize visibleEvents to prevent unnecessary re-renders when array reference changes
  const visibleEvents = useMemo(() => visibleEventsProp, [JSON.stringify(visibleEventsProp)]);

  // Spacing configuration
  const CARD_SPACING = 8;
  const CARD_WIDTH = SCREEN_WIDTH * 0.8;
  const PAGE_WIDTH = CARD_WIDTH + CARD_SPACING;
  const ref = useRef(null);
  const favsRef = useRef<ActionSheetRef>(null);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const CAROUSEL_HEIGHT = useMemo(() => (Platform.OS === 'android' ? 120 : 110) * fontScale, [Platform]);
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

    // Check if visibleEvents actually changed (deep comparison)
    const eventsChanged =
      prevVisibleEventsRef.current.length !== visibleEvents.length ||
      prevVisibleEventsRef.current.some((id, idx) => id !== visibleEvents[idx]);

    if (eventsChanged) {
      prevVisibleEventsRef.current = visibleEvents;
    }

    const index = visibleEvents.indexOf(selectedEventId ?? -1);

    // Validate index is within bounds
    if (index >= visibleEvents.length) {
      return;
    }

    // If visible events changed, we must scroll to keep carousel in sync
    // even if the index number stays the same (different data at same index)
    const forceScroll = eventsChanged && index !== -1;

    // Skip scroll if user is swiping UNLESS events changed (zoom/pan scenario)
    if (isUserSwipingRef.current && !forceScroll) {
      return;
    }

    // Only scroll if:
    // 1. The selected event ID changed, OR
    // 2. The visible events array changed (which might affect the index) OR
    // 3. The index changed
    const indexChanged = index !== lastScrolledIndexRef.current;
    const shouldScroll = index !== -1 && (selectedEventId !== lastScrolledEventIdRef.current || eventsChanged || indexChanged);

    if (shouldScroll) {
      // Mark that we're doing a programmatic scroll
      isProgrammaticScrollingRef.current = true;

      // Clear any pending scroll timers
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
      if (scrollFlagTimerRef.current) {
        clearTimeout(scrollFlagTimerRef.current);
      }

      // When events changed, delay the scroll slightly to ensure carousel has processed the new data
      const scrollDelay = eventsChanged ? 100 : 0;

      scrollTimerRef.current = setTimeout(() => {
        if (ref.current && isMountedRef.current) {
          (ref.current as any).scrollTo({ index, animated: false });

          // Update refs to track this scroll
          lastScrolledIndexRef.current = index;
          lastScrolledEventIdRef.current = selectedEventId;
        }

        // Clear the flag after scroll completes
        scrollFlagTimerRef.current = setTimeout(() => {
          if (isMountedRef.current) {
            isProgrammaticScrollingRef.current = false;
          }
        }, 300);
      }, scrollDelay);
    }
  }, [selectedEventId, visibleEvents]);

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
      const isLoading = !event; // Show loading if event data is missing
      return (
        <View key={`card-${item}`} style={{ width: PAGE_WIDTH, paddingRight: CARD_SPACING, paddingLeft: CARD_SPACING }}>
          <MapCard
            id={item}
            style={{ width: CARD_WIDTH }}
            imageUrl={event?.imageUrl || ''}
            title={event?.name || ''}
            dates={event?.dates || []}
            venue={event?.venue || ''}
            isFavorite={favourites.ids?.includes(item)}
            isLoading={isLoading}
            url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
              event?.redirectUrl || ''
            }`}
            onHeartPress={onHeartPress}
          />
        </View>
      );
    },
    [
      events.byId,
      favourites,
      selectedCountry,
      selectedLanguage?.code,
      CARD_WIDTH,
      PAGE_WIDTH,
      CARD_SPACING,
      onHeartPress,
    ],
  );

  const renderSingleItem = ({ item }: { item: number }) => {
    const event = events.byId[item];
    const isLoading = !event; // Show loading if event data is missing

    return (
      <MapCard
        id={item}
        imageUrl={event?.imageUrl || ''}
        title={event?.name || ''}
        dates={event?.dates || []}
        venue={event?.venue || ''}
        isFavorite={favourites.ids?.includes(item)}
        isLoading={isLoading}
        style={[{ width: SCREEN_WIDTH - 32 }, { marginHorizontal: 16 }]}
        url={`${Config.MINI_SITE_URL}/${selectedCountry.toLowerCase()}-${selectedLanguage?.code}${
          event?.redirectUrl || ''
        }`}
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
  const swipeIdleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isProgrammaticScrollingRef = useRef(false);
  const lastScrolledIndexRef = useRef<number>(-1);
  const lastScrolledEventIdRef = useRef<number | null>(null);
  const prevVisibleEventsRef = useRef<number[]>(visibleEvents);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scrollFlagTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  // Cleanup timers on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (swipeIdleTimerRef.current) {
        clearTimeout(swipeIdleTimerRef.current);
      }
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
      if (scrollFlagTimerRef.current) {
        clearTimeout(scrollFlagTimerRef.current);
      }
    };
  }, []);

  // Mark "swiping" whenever progress changes; clear a moment after it stops.
  const onProgressChange = useCallback(
    (_offsetProgress: number, _absoluteProgress: number) => {
      swipingRef.current = true;
      if (swipeIdleTimerRef.current) clearTimeout(swipeIdleTimerRef.current);
      swipeIdleTimerRef.current = setTimeout(() => {
        swipingRef.current = false;
      }, 600); // Extended to 600ms for smooth completion
    },
    [swipingRef],
  );

  // Calculate initial index based on selected event
  const initialIndex = useMemo(() => {
    if (!selectedEventId) return 0;
    const index = visibleEvents.indexOf(selectedEventId);
    const calculatedIndex = index === -1 ? 0 : index;
    return calculatedIndex;
  }, [selectedEventId, visibleEvents]);

  return (
    <View style={[styles.floatingList, { height: CAROUSEL_HEIGHT, bottom: bottom + 40 }]}>
      {visibleEvents.length === 1 ? (
        renderSingleItem({ item: visibleEvents[0] })
      ) : (
        <Carousel
          ref={ref}
          vertical={false}
          loop={true}
          autoPlay={false}
          data={visibleEvents}
          width={PAGE_WIDTH}
          height={CAROUSEL_HEIGHT}
          style={{
            width: SCREEN_WIDTH,
          }}
          pagingEnabled={true}
          modeConfig={modeConfig}
          windowSize={Math.min(visibleEvents.length, 10)}
          defaultIndex={initialIndex}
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
