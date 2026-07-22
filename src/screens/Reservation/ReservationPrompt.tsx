import React, { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';

export const RESERVATION_PROMPT_ID = 'reservation-prompt';

type ReservationPromptProps = {
  onPrimaryPress: () => void;
  onSecondaryPress: () => void;
};

const ReservationPrompt = forwardRef<ActionSheetRef, ReservationPromptProps>((props, ref) => {
  const { onPrimaryPress, onSecondaryPress } = props;
  const t = useT();

  return (
    <BottomSheet
      ref={ref}
      id={RESERVATION_PROMPT_ID}
      title={t('Do you want to leave your reservation?')}
      gestureEnabled={false}
      closeOnTouchBackdrop={false}
    >
      <Spacer spacing={24} />
      <Text style={styles.subtitle}>
        {t('If you close this window, your reservation will not be completed and any changes may be lost.')}
      </Text>
      <Spacer spacing={24} />
      <PrimaryButton
        primaryLabel={t('Continue reservation')}
        isDisabled={false}
        onPress={onPrimaryPress}
        isLoading={false}
      />
      <Spacer spacing={16} />
      <SecondaryButton label={t('Leave reservation')} isDisabled={false} onPress={onSecondaryPress} outline />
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
