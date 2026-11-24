import { forwardRef } from 'react';
import { useT } from '@transifex/react';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import UsefulInformationContent from '@components/UsefulInformationContent';
import { useEventDetailsStore } from '@store';
import type { MappedEventDate } from '../../../types/eventDetails';

import VenueMapWebView from '../../OrderDetails/VenueMapWebView';

type Props = {
  /** The date to describe (e.g. the one being booked). Defaults to the event's first date. */
  date?: MappedEventDate;
};

const EventUsefulInfoSheet = forwardRef<BottomSheetRef, Props>(({ date }, ref) => {
  const t = useT();
  const storeFirstDate = useEventDetailsStore((state) => state.dates[0]);
  const firstDate = date ?? storeFirstDate;

  return (
    <BottomSheet ref={ref} title={t('Useful information')} scrollable>
      {firstDate ? (
        <UsefulInformationContent
          eventProperties={{
            eventId: Number(firstDate.eventId),
            duration: firstDate.duration ?? 0,
            intermission: firstDate.intermission,
            accessibility: firstDate.accessibility,
            accessInfo: firstDate.accessInfo,
            venueMapUrl: firstDate.venueMapUrl,
            isStreaming: firstDate.isStreaming,
            hasSeats: firstDate.hasSeats,
            hasParking: firstDate.hasParking,
            producerId: null,
            producerName: firstDate.producerName,
            allowCancel: firstDate.allowCancel,
            cancellationPolicy: 0,
            allowUpdate: firstDate.allowUpdate,
            venueId: Number(firstDate.venue.id),
            venueName: firstDate.venue.name,
            venueLatitude: null,
            venueLongitude: null,
            ticketDeliveryDelay: '',
            hasNumberedSeats: false,
            hasTwoLevelFloorplan: false,
            hasUnnumberedSections: false,
            soldOut: firstDate.soldOut,
          }}
          VenueMap={VenueMapWebView}
        />
      ) : null}
    </BottomSheet>
  );
});

export default EventUsefulInfoSheet;
