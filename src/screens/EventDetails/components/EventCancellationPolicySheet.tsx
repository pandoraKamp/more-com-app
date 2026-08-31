import { forwardRef } from 'react';
import { useT } from '@transifex/react';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import CancellationPolicyContent from '@components/CancellationPolicyContent';
import { useEventDetailsStore } from '@store';

const EventCancellationPolicySheet = forwardRef<BottomSheetRef>((_, ref) => {
  const t = useT();
  const allowCancel = useEventDetailsStore()?.content?.allowCancel;
  const allowUpdate = useEventDetailsStore()?.content?.allowUpdate;
  const cancellationPolicy = useEventDetailsStore()?.content?.cancellationPolicy;

  return (
    <BottomSheet ref={ref} title={t('Ticket cancellation and change policy')} scrollable>
      <CancellationPolicyContent
        allowCancel={allowCancel}
        allowUpdate={allowUpdate}
        cancellationPolicy={cancellationPolicy}
      />
    </BottomSheet>
  );
});

export default EventCancellationPolicySheet;
