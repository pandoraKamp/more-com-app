import React, { forwardRef } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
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
    <ActionSheet
      ref={ref}
      id={RESERVATION_PROMPT_ID}
      gestureEnabled={false}
      closeOnTouchBackdrop={false}
      indicatorStyle={styles.indicator}
      useBottomSafeAreaPadding={false}
    >
      <View style={styles.container}>
        <Text style={styles.title}>{t('Do you want to leave your reservation?')}</Text>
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
      </View>
      <Spacer spacing={32} />
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },
  indicator: {
    backgroundColor: Theme.colors.darkBlue[200],
    marginTop: 16,
    height: 4,
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default ReservationPrompt;
