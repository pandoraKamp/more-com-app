import React, { forwardRef, useEffect } from 'react';
import { StyleSheet, Text } from 'react-native';
import { BottomSheetRef } from '@components/BottomSheet';
import { useT } from '@transifex/react';

import { useReservationStore } from '@store';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import ButtonPair from '@components/buttons/ButtonPair';

import { Theme } from '@theme';

export const RESERVATION_PROMPT_ID = 'reservation-prompt';

type ReservationPromptProps = {
  onPrimaryPress: () => void;
  onSecondaryPress: () => void;
};

const ReservationPrompt = forwardRef<BottomSheetRef, ReservationPromptProps>((props, ref) => {
  const { onPrimaryPress, onSecondaryPress } = props;
  const t = useT();
  const isExpired = useReservationStore((state) => state.isExpired);

  useEffect(() => {
    if (isExpired) {
      (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    }
  }, [isExpired]);

  return (
    <BottomSheet
      ref={ref}
      id={RESERVATION_PROMPT_ID}
      title={t('Do you want to leave your reservation?')}
      gestureEnabled={false}
      closeOnTouchBackdrop
    >
      <Spacer spacing={24} />
      <Text style={styles.subtitle}>
        {t('If you close this window, your reservation will not be completed and any changes may be lost.')}
      </Text>
      <Spacer spacing={24} />
      <ButtonPair
        primaryLabel={t('No')}
        secondaryLabel={t('Yes')}
        onPrimaryPress={onPrimaryPress}
        onSecondaryPress={onSecondaryPress}
        horizontal
      />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default ReservationPrompt;
