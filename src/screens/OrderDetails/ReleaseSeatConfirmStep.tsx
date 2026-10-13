import { useT } from '@transifex/react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';
import ButtonPair from '@components/buttons/ButtonPair';

import { Theme } from '@theme';
import { SeasonEvent } from '../../types/orderDetails';

interface ReleaseSeatConfirmStepProps {
  selectedEvents: SeasonEvent[];
  isLoading: boolean;
  onConfirm: () => void;
  onBack: () => void;
}

const ReleaseSeatConfirmStep = ({ selectedEvents, isLoading, onConfirm, onBack }: ReleaseSeatConfirmStepProps) => {
  const t = useT();

  const hasRefund = selectedEvents.some((e) => (e.refundAmount ?? 0) > 0);
  const hasImmediateRefund = selectedEvents.some((e) => (e.refundAmount ?? 0) > 0 && !e.shouldRefundAfterSale);
  const totalRefund = selectedEvents.reduce((sum, e) => sum + (e.refundAmount ?? 0), 0).toFixed(2);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>
        {hasImmediateRefund
          ? t('Are you sure you want to release your seat(s) and issue a refund?')
          : t('Are you sure you want to release your seat(s)?')}
      </Text>
      {hasRefund ? (
        <>
          <Spacer spacing={16} />
          <Text style={styles.refundAmount}>
            {t('Refund Amount')}: {totalRefund}€
          </Text>
          <Spacer spacing={8} />
          <Text style={styles.refundNote}>
            {hasImmediateRefund
              ? t('The refund will be processed to the ')
              : t('The refund will be issued after the seat is resold')}
            {hasImmediateRefund ? (
              <Text style={styles.refundAmount}>
                {t('original payment method and completed within 1-6 business days. ')}
              </Text>
            ) : null}
          </Text>
          <Spacer spacing={24} />
        </>
      ) : (
        <>
          <Spacer spacing={8} />
          <Text style={styles.refundNote}>
            {t('The selected seats are ')}
            <Text style={styles.refundAmount}>{t('non-refundable.')}</Text>
          </Text>
          <Spacer spacing={24} />
        </>
      )}
      <ButtonPair
        horizontal
        outline
        primaryLabel={t('Yes')}
        onPrimaryPress={onConfirm}
        isPrimaryDisabled={isLoading}
        isLoading={isLoading}
        secondaryLabel={t('Cancel')}
        onSecondaryPress={onBack}
        isSecondaryDisabled={isLoading}
      />
      <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  refundAmount: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  refundNote: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default ReleaseSeatConfirmStep;
