import { useCallback } from 'react';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';

import { NATIVE_BOOKING_ROUTES } from '../../../constants/routes';
import type { MappedEventDate } from '../../../types/eventDetails';

const NO_FILTERS = { venueIds: [], cityNames: [], nearMe: false };

/**
 * Tickets button for the venue page: hands the venue's dates to the native booking flow, the
 * same way the event page's buy button does (several dates → EventDatesScreen, one → SectionPicker).
 * No label (= no button) when the venue has no upcoming dates.
 */
export const useVenueBooking = (dates: MappedEventDate[]) => {
  const t = useT();
  const navigation = useNavigation<any>();

  const openBooking = useCallback(() => {
    const store = useEventDetailsStore.getState();
    // The booking screens read the shared event details store. Clear the content so they don't show
    // the last event group's title/banner: with no content they title each date by its playTitle.
    // An event page underneath reloads its own data when it regains focus (useEventDetailsData).
    store.setContent(null);
    store.setDates(dates);
    // Filters picked for another event's dates (e.g. its venues) don't apply here
    store.setEventDatesFilterPending(NO_FILTERS);
    store.setEventDatesAppliedFilters({ ...NO_FILTERS, dateRange: { start: null, end: null } });

    if (dates.length > 1) navigation.navigate(NATIVE_BOOKING_ROUTES.EVENT_DATES);
    else if (dates[0]) navigation.navigate(NATIVE_BOOKING_ROUTES.SECTION_PICKER, { date: dates[0] });
  }, [dates, navigation]);

  return {
    buyButtonLabel: dates.length ? t('Tickets') : null,
    onBuyPress: openBooking,
  };
};
