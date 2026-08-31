import { forwardRef } from 'react';
import { useT } from '@transifex/react';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import UsefulInformationContent from '@components/UsefulInformationContent';
import { useEventDetailsStore } from '@store';

import VenueMapWebView from '../../OrderDetails/VenueMapWebView';

const EventUsefulInfoSheet = forwardRef<BottomSheetRef>((_, ref) => {
  const t = useT();
  const firstDate = useEventDetailsStore((state) => state.dates[0]);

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
