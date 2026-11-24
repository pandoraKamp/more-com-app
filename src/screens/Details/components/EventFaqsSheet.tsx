import { forwardRef } from 'react';
import { useT } from '@transifex/react';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';

const EventFaqsSheet = forwardRef<BottomSheetRef>((_, ref) => {
  const t = useT();

  return (
    <BottomSheet ref={ref} title={t('Frequent questions')} scrollable>
      {/* Add content here */}
    </BottomSheet>
  );
});

export default EventFaqsSheet;
