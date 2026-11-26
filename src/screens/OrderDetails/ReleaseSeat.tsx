import { useState } from 'react';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import { Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { ScrollView } from 'react-native-gesture-handler';

import { useOrdersStore } from '@store';
import { getSeasonTicketEvents, releaseSeats } from '@api';

import Spacer from '@components/Spacer';
import { useSheetBottomInset } from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import { mapSeasonEvents } from '../../mappings/getOrderDetails';
import ReleaseSeatTicketStep from './ReleaseSeatTicketStep';
import ReleaseSeatEventStep from './ReleaseSeatEventStep';
import ReleaseSeatConfirmStep from './ReleaseSeatConfirmStep';

import { Theme } from '@theme';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { ORDER_STATUS } from '../../constants/orderDetails';

interface ReleaseSeatProps {
  onClose?: () => void;
}

const ReleaseSeat = ({ onClose }: ReleaseSeatProps) => {
  const t = useT();
  const { height: screenHeight } = useWindowDimensions();
  const bottomInset = useSheetBottomInset();
  // Fixed height = max sheet size minus actionSheetContainer paddingTop (24) and the navigation bar inset under it
  const containerHeight = screenHeight * 0.9 - 24 - bottomInset;

  const tickets = (useOrdersStore()?.orderTickets ?? []).filter((t) => t.status !== ORDER_STATUS.CANCELLED);
  const seasonEvents = useOrdersStore()?.seasonEvents ?? [];
  const setSeasonEvents = useOrdersStore()?.setSeasonEvents;

  const [selectedTickets, setSelectedTickets] = useState<number[]>([]);
  const [selectedSeasonEvents, setSelectedSeasonEvents] = useState<string[]>([]);
  const [step, setStep] = useState(0); // 0: select season tickets, 1: select events, 2: confirmation

  const { mutate: fetchSeasonEvents, isPending: isFetchingEvents } = useMutation({
    mutationFn: getSeasonTicketEvents,
    onSuccess: (data) => {
      setSeasonEvents(mapSeasonEvents(data));
      setStep(1);
    },
    onError: (err) => {
      console.error('[ReleaseSeat] Error fetching season events:', err);
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
        text1: t('Something went wrong'),
      });
      onClose();
    },
  });

  const { mutate: doReleaseSeats, isPending: isReleasing } = useMutation({
    mutationFn: releaseSeats,
    onSuccess: () => {
      onClose?.();
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
        text1: selectedTickets?.length > 1 ? t('Seats released successfully') : t('Seat released successfully'),
      });
    },
    onError: (err) => {
      console.error('[ReleaseSeat] Error releasing seats:', err);
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
        text1: t('Something went wrong'),
      });
    },
  });

  const isLoading = isFetchingEvents || isReleasing;

  const handleTicketPress = (ticketId: number | 'all') => {
    if (ticketId === 'all') {
      setSelectedTickets(selectedTickets.length === tickets.length ? [] : tickets.map((tk) => tk.id));
      return;
    }
    setSelectedTickets((prev) =>
      prev.includes(ticketId) ? prev.filter((id) => id !== ticketId) : [...prev, ticketId],
    );
  };

  const handleFetchEvents = () => {
    if (selectedTickets.length === 0) return;
    fetchSeasonEvents(selectedTickets);
  };

  const selectableEvents = seasonEvents.filter((e) => e.releaseState === 1);

  const handleEventPress = (compositeId: string | 'all') => {
    if (compositeId === 'all') {
      setSelectedSeasonEvents(
        selectedSeasonEvents.length === selectableEvents.length ? [] : selectableEvents.map((e) => e.compositeId),
      );
      return;
    }
    const event = seasonEvents.find((e) => e.compositeId === compositeId);
    if (!event || event.releaseState !== 1) return;
    setSelectedSeasonEvents((prev) =>
      prev.includes(compositeId) ? prev.filter((id) => id !== compositeId) : [...prev, compositeId],
    );
  };

  const selectedEvents = seasonEvents.filter((e) => selectedSeasonEvents.includes(e.compositeId) && e.ticketId && e.id);

  const handleRelease = () => {
    const payload = selectedEvents.map((e) => ({ TicketId: e.ticketId, EventId: e.id }));
    if (payload.length === 0) return;
    doReleaseSeats(payload);
  };

  return (
    <View style={[styles.container, { height: step < 2 ? containerHeight : undefined }]}>
      <Text style={styles.title}>{t('Release your seat')}</Text>
      <Spacer spacing={16} />
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scrollView}>
        {step === 0 ? (
          <ReleaseSeatTicketStep
            tickets={tickets}
            selectedTickets={selectedTickets}
            onTicketPress={handleTicketPress}
          />
        ) : step === 1 ? (
          <ReleaseSeatEventStep
            seasonEvents={seasonEvents}
            selectedSeasonEvents={selectedSeasonEvents}
            onEventPress={handleEventPress}
            onBack={() => setStep(0)}
          />
        ) : (
          <ReleaseSeatConfirmStep
            selectedEvents={selectedEvents}
            isLoading={isLoading}
            onConfirm={handleRelease}
            onBack={() => setStep(1)}
          />
        )}
      </ScrollView>
      {step < 2 ? (
        <View style={styles.buttonContainer}>
          <PrimaryButton
            primaryLabel={step === 0 ? t('Select tickets') : t('Release your seat')}
            onPress={step === 0 ? handleFetchEvents : () => setStep(2)}
            isDisabled={(step === 0 ? selectedTickets.length === 0 : selectedSeasonEvents.length === 0) || isLoading}
            isLoading={isLoading}
          />
          <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
  },
  buttonContainer: {
    paddingTop: 16,
  },
});

export default ReleaseSeat;
