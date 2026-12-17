import { Fragment, forwardRef } from 'react';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import OrganiserInfo from '@components/OrganiserInfo';
import Spacer from '@components/Spacer';

/**
 * The event's organizer(s) (playdetails/getProducers, already loaded into the store by
 * useEventDetailsData), in the same card as the order details Organiser drawer.
 */
const EventOrganizerSheet = forwardRef<BottomSheetRef>((_, ref) => {
  const t = useT();
  const organizers = useEventDetailsStore((state) => state.organizers);

  return (
    <BottomSheet ref={ref} title={t('Organiser')} scrollable>
      {organizers.map((organizer, index) => (
        <Fragment key={`${organizer.displayName}-${index}`}>
          {index > 0 ? <Spacer spacing={12} /> : null}
          <OrganiserInfo organiser={{ ...organizer, name: organizer.displayName }} />
        </Fragment>
      ))}
      <Spacer spacing={24} />
    </BottomSheet>
  );
});

export default EventOrganizerSheet;
