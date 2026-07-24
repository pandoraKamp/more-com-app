import React, { forwardRef } from 'react';
import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import CountrySelect from './CountrySelect';

type CountrySelectModalProps = {
  onDismiss: () => void;
};

const CountrySelectModal = forwardRef<BottomSheetRef, CountrySelectModalProps>((props, ref) => {
  const { onDismiss } = props;

  return (
    <BottomSheet ref={ref} onClose={onDismiss}>
      <CountrySelect onDismiss={onDismiss} />
    </BottomSheet>
  );
});

export default CountrySelectModal;
