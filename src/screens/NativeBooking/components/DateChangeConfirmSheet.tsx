import React, { forwardRef } from 'react';
import { Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import dayjs from 'dayjs';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import Spacer from '@components/Spacer';
import ButtonPair from '@components/buttons/ButtonPair';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../../mappings/getEventDetails';

type Props = {
  currentDate: MappedEventDate;
  pendingDate: MappedEventDate | null;
  selectedSeatCount: number;
  selectedLanguage: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const DateChangeConfirmSheet = forwardRef<BottomSheetRef, Props>(
  ({ currentDate, pendingDate, selectedSeatCount, selectedLanguage, onConfirm, onCancel }, ref) => {
    const t = useT();

    return (
      <BottomSheet ref={ref} title={t('Change date?')}>
        {pendingDate ? (
          <>
            <Spacer spacing={8} />
            <Text style={styles.warning}>
              {t('Your {count} seats for', { count: selectedSeatCount })}
              <Text style={styles.warningBold}>{` ${dayjs(currentDate.date).locale(selectedLanguage).format('ddd D MMM')} `}</Text>
              {t('will be removed. Each reservation corresponds to one date.')}
            </Text>
            <Spacer spacing={16} />
            <ButtonPair
              primaryLabel={t('Change to {date}', { date: dayjs(pendingDate.date).locale(selectedLanguage).format('D MMM') })}
              secondaryLabel={t('Stay at {date}', { date: dayjs(currentDate.date).locale(selectedLanguage).format('D MMM') })}
              onPrimaryPress={onConfirm}
              onSecondaryPress={onCancel}
              outline
              primaryFirst
            />
          </>
        ) : null}
      </BottomSheet>
    );
  },
);

const styles = StyleSheet.create({
  warning: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
  },
  warningBold: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
});

export default DateChangeConfirmSheet;
