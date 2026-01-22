import { useState } from 'react';
import { useT } from '@transifex/react';
import { Pressable } from 'react-native-gesture-handler';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';

import { useOrdersStore } from '@store';
import { cancelTickets } from '@api';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import SecondaryButton from '@components/buttons/SecondaryButton';
import ShareTicketCard from './ShareTicketCard';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';

interface CancelTicketsProps {
  onClose?: () => void;
}

const CancelTickets = ({ onClose }: CancelTicketsProps) => {
  const t = useT();
  const tickets = useOrdersStore()?.orderTickets ?? [];
  const [selectedTickets, setSelectedTickets] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(0); // 0: selection, 1: confirmation
  const { mutate: cancelTicket } = useMutation({
    mutationFn: cancelTickets,
    onSuccess: (result: any) => {
      console.log('Tickets cancelled successfully:', result);
    },
    onError: (err) => {
      console.error('Error cancelling tickets:', err);
    },
  });
  const cancellableTickets = tickets.filter((ticket) => ticket.status === 'CO');

  const handleTicketPress = (ticketId: number | 'all') => {
    if (ticketId === 'all') {
      if (selectedTickets.length === cancellableTickets.length) {
        setSelectedTickets([]);
        return;
      }
      setSelectedTickets(cancellableTickets.map((ticket) => ticket.id));
      return;
    }
    if (selectedTickets.includes(ticketId)) {
      setSelectedTickets(selectedTickets.filter((id) => id !== ticketId));
    } else {
      setSelectedTickets([...selectedTickets, ticketId]);
    }
  };

  const handleConfirmationStep = () => {
    if (selectedTickets.length === 0) return;
    setStep(1);
  };

  const handleCancelTickets = async () => {
    setIsLoading(true);

    try {
      // Filter to only include selected tickets that are cancellable
      const ticketIdsToCancel = tickets
        .filter((ticket) => selectedTickets.includes(ticket.id) && ticket.status === ORDER_STATUS.COMPLETED)
        .map((ticket) => ticket.id);

      // Call the cancel API
      cancelTicket(ticketIdsToCancel);

      // Refresh order details and tickets
    } catch (error: any) {
      console.error('[CancelTickets] Error cancelling tickets:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calculateRefundAmount = () => {
    return tickets
      .filter((ticket) => selectedTickets.includes(ticket.id))
      .reduce((sum, ticket) => sum + ticket.priceRaw, 0)
      .toFixed(2);
  };

  const hasRefundableTickets = tickets.some((ticket) => selectedTickets.includes(ticket.id) && ticket.priceRaw > 0);
  const { height: windowHeight } = useWindowDimensions();
  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.scrollView, { minHeight: step === 0 ? windowHeight : 0 }]}
        showsVerticalScrollIndicator={false}
      >
        {step === 0 ? (
          <>
            <Text style={styles.semiboldText}>{t('Cancel Tickets')}</Text>
            <Spacer spacing={16} />
            <Text style={styles.normalText}>{t('Please select the tickets you want to cancel')}</Text>
            <Spacer spacing={16} />
            {cancellableTickets?.length > 0 ? (
              <Pressable onPress={handleTicketPress.bind(null, 'all')}>
                {({ pressed }) => (
                  <Text style={pressed ? styles.pressedText : styles.pressableText}>
                    {selectedTickets.length === cancellableTickets.length ? t('Unselect all') : t('Select all')}
                  </Text>
                )}
              </Pressable>
            ) : null}
            <Spacer spacing={24} />
            {tickets.map((ticket) => (
              <ShareTicketCard
                key={ticket.id}
                ticket={ticket}
                selectedTickets={selectedTickets}
                onPress={handleTicketPress.bind(null, ticket.id)}
                mode={'cancel'}
              />
            ))}
          </>
        ) : (
          <View style={styles.confirmationContainer}>
            <Text style={styles.confirmationTitle}>
              {hasRefundableTickets
                ? t('Are you sure you want to cancel the selected tickets?')
                : t('Are you sure you want to cancel the selected free tickets?')}
            </Text>
            <Spacer spacing={16} />
            {hasRefundableTickets ? (
              <>
                <Text style={styles.refundAmount}>
                  {t('Refund Amount')}: {calculateRefundAmount()}€
                </Text>
                <Spacer spacing={8} />
                <Text style={styles.refundNote}>
                  {t('The refund will be processed to your original payment method')}
                </Text>
                <Spacer spacing={8} />
                <Text style={styles.refundNote}>{t('Please allow 5-10 business days for the refund to appear')}</Text>
                <Spacer spacing={24} />
              </>
            ) : null}
          </View>
        )}
      </ScrollView>
      <View style={styles.buttonContainer}>
        {step === 0 ? (
          <PrimaryButton
            primaryLabel={selectedTickets.length > 1 ? t('Cancel tickets') : t('Cancel ticket')}
            onPress={handleConfirmationStep}
            isDisabled={selectedTickets.length === 0}
            isLoading={isLoading}
          />
        ) : (
          <View style={styles.confirmationButtons}>
            <View style={styles.buttonWrapper}>
              <SecondaryButton label={t('Cancel')} onPress={() => setStep(0)} isDisabled={isLoading} />
            </View>
            <Spacer spacing={16} horizontal />
            <View style={styles.buttonWrapper}>
              <PrimaryButton
                primaryLabel={t('Confirm')}
                onPress={handleCancelTickets}
                isDisabled={isLoading}
                isLoading={isLoading}
              />
            </View>
          </View>
        )}
        <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flexGrow: 1,
  },
  buttonContainer: {
    paddingTop: 16,
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  pressableText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  confirmationContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  confirmationTitle: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  refundAmount: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  refundNote: {
    color: Theme.colors.darkBlue[700],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  confirmationButtons: {
    flexDirection: 'row',
    width: '100%',
  },
  buttonWrapper: {
    flex: 1,
  },
});

export default CancelTickets;
