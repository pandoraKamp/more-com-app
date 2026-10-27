import { forwardRef } from 'react';
import { useT } from '@transifex/react';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';

const EventDateSelectionSheet = forwardRef<BottomSheetRef>((_, ref) => {
  const t = useT();

  return (
    <BottomSheet ref={ref} title={t('Select date')} scrollable>
      {/* TODO: implement date selection UI */}
    </BottomSheet>
  );
});

export default EventDateSelectionSheet;
