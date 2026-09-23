import React, { useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';
import { BottomSheetRef } from '@components/BottomSheet';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { MoreIcons } from '@components/icons';

import { useReservationStore } from '@store';
import { Theme } from '@theme';

type Props = {
  visible: boolean;
  onDismiss: () => void;
};

const ReservationProductsUpdatedSheet = ({ visible, onDismiss }: Props) => {
  const t = useT();
  const ref = React.useRef<BottomSheetRef>(null);
  const isExpired = useReservationStore((state) => state.isExpired);

  React.useEffect(() => {
    if (visible) {
      ref.current?.show();
    } else {
      ref.current?.hide();
    }
  }, [visible]);

  useEffect(() => {
    if (isExpired) {
      ref.current?.hide();
    }
  }, [isExpired]);

  return (
    <BottomSheet
      ref={ref}
      title={t('Your reservation has been updated')}
      titleAlign="center"
      icon={<MoreIcons name="clock" size={40} color={Theme.colors.orange[500]} />}
      onClose={onDismiss}
    >
      <Spacer spacing={4} />
      <Text style={styles.message}>
        {t('Some products that are no longer available were automatically removed from your reservation. Please review the selected products before proceeding.')}
      </Text>
      <Spacer spacing={32} />
      <PrimaryButton primaryLabel={t('Continue_reservation')} onPress={() => ref.current?.hide()} />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  message: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    textAlign: 'center',
  },
});

export default ReservationProductsUpdatedSheet;
