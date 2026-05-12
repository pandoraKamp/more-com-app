import React, { useCallback, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useT } from '@transifex/react';

import { getReservation, getCountryCodes } from '@api';
import {
  mapReservationData,
  mapReservationProducts,
  mapReservationTickets,
  mapCountryCodes,
  initTicketPersonData,
} from '../../mappings/getReservation';
import { useReservationStore } from '@store';

import ReservationSkeleton from './ReservationSkeleton';
import ErrorScreen from '@components/errorHandling/ErrorScreen';

import type { StoreProduct } from '../../types/reservation';

export type ReservationScreenParams = {
  reservationId: string;
  eventId: string;
  sourceStack: 'home' | 'search' | 'orders';
};

const ReservationScreen = ({ route }: any) => {
  const { reservationId } = route.params as ReservationScreenParams;
  const t = useT();
  const setReservationData = useReservationStore((state) => state.setReservationData);
  const setCountryCodes = useReservationStore((state) => state.setCountryCodes);
  const resetReservationStore = useReservationStore((state) => state.resetReservationStore);

  const reservationMutation = useMutation({
    mutationFn: () => getReservation(reservationId),
    onSuccess: (response) => {
      const raw: any = response.data;
      const data = mapReservationData(raw);
      const products = mapReservationProducts(raw.products ?? raw.Products ?? []) as StoreProduct[];
      const tickets = mapReservationTickets(raw.tickets ?? raw.Tickets ?? []);
      const ticketPersonData = initTicketPersonData(tickets);
      setReservationData(data, products, tickets, ticketPersonData);
    },
  });

  const countryCodesMutation = useMutation({
    mutationFn: () => getCountryCodes(),
    onSuccess: (data) => {
      setCountryCodes(mapCountryCodes(data as any[]));
    },
  });

  const fetchAllData = useCallback(() => {
    reservationMutation.mutate();
    countryCodesMutation.mutate();
  }, []);

  useEffect(() => {
    fetchAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      resetReservationStore();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLoading = reservationMutation.isPending || countryCodesMutation.isPending;
  const isError = reservationMutation.isError;

  if (isLoading) {
    return <ReservationSkeleton />;
  }

  if (isError) {
    return (
      <ErrorScreen
        onPressTryAgain={fetchAllData}
        label={t('Try again')}
        title={t('Oops! Something went wrong.')}
        subtitle={t('Try again in a few seconds or check your connection.')}
      />
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.text}>ReservationScreen — {reservationId}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 16,
  },
  text: {
    fontSize: 16,
  },
});

export default ReservationScreen;
