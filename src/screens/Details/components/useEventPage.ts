import { useEffect, useRef } from 'react';
import { useNavigation } from '@react-navigation/native';
import CookieManager from '@react-native-cookies/cookies';
import Config from 'react-native-config';

import { useEventDetailsStore, useReservationStore } from '@store';
import { BottomSheetRef } from '@components/BottomSheet';
import useEventDetailsData from './useEventDetailsData';
import { useEventFavourite } from './useEventFavourite';
import { useDetailsShare } from './useDetailsShare';
import { useQueueGate } from '../../../hooks/useQueueGate';

import { NATIVE_BOOKING_ROUTES } from '../../../constants/routes';

/**
 * Everything an event-group view needs (EventView and CinemaView): content/dates/media for the
 * selected event group, favourite state, coupon cleanup and the buy action.
 */
export const useEventPage = () => {
  const navigation = useNavigation<any>();
  const { loading: dataLoading, error, retry, eventPath, mappedContent } = useEventDetailsData();
  const share = useDetailsShare(eventPath, mappedContent?.title);
  const dates = useEventDetailsStore((state) => state.dates);
  const media = useEventDetailsStore((state) => state.media);

  // High-traffic dates: Queue-it's waiting room before the seat picker.
  const { openBooking, checking: queueChecking } = useQueueGate();

  const loginRef = useRef<BottomSheetRef>(null);
  const {
    eventId,
    isFavorite,
    isPending: favoritePending,
    toggleFavorite,
  } = useEventFavourite({ onAuthRequired: () => loginRef.current?.show() });
  // Only events in the loaded events list can be favourited.
  const canFavorite = eventId != null;

  const setActivatedCoupon = useReservationStore((s) => s.setActivatedCoupon);
  useEffect(
    () => () => {
      const url = Config.BASE_URL_HOME_API as string;
      setActivatedCoupon(null);
      for (const name of ['ActivatedCoupon', 'ActivatedCouponCategory', 'ActivatedMemberEmail']) {
        CookieManager.clearByName(url, name);
      }
    },
    [setActivatedCoupon],
  );

  // Several dates: the queue is checked when one is picked (EventDatesScreen).
  const handleBuyPress = () => {
    if (dates.length > 1) navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES);
    else if (dates[0]) {
      // openBooking(dates[0].eventId, { name: NATIVE_BOOKING_ROUTES.SECTION_PICKER, params: { date: dates[0] } });
      navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: dates[0] });
    }
  };

  // Prefer the official trailer, otherwise the first video.
  const trailerUrl =
    (media?.videos.find((v) => v.title.toLowerCase().includes('official trailer')) ?? media?.videos[0])?.url ??
    undefined;

  return {
    loading: dataLoading,
    error,
    retry,
    share,
    /** Minutes — movie data first, then the first date (shown in the cinema banner). */
    duration: mappedContent?.movie?.duration ?? dates[0]?.duration ?? null,
    content: mappedContent,
    trailerUrl,
    buyButtonLabel: mappedContent?.buyButtonLabel ?? null,
    handleBuyPress,
    buyLoading: queueChecking,
    loginRef,
    isFavorite,
    favoritePending,
    toggleFavorite: canFavorite ? toggleFavorite : undefined,
  };
};

export type EventPage = ReturnType<typeof useEventPage>;
