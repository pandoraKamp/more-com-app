import React, { useCallback, useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getReservation, getCountryCodes } from '@api';
import { logEvent, formatApiErrorParams } from '../../helpers/analyticsHelper';
import { logBreadcrumb } from '../../helpers/breadcrumbs';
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
import ReservationHeader from './ReservationHeader';
import ReservationEventDetails from './ReservationEventDetails';
import ReservationContactDetails from './ReservationContactDetails';
import ReservationTerms from './ReservationTerms';
import ReservationOrderSummary from './ReservationOrderSummary';
import ReservationExpired from './ReservationExpired';

import type { StoreProduct } from '../../types/reservation';
import { Theme } from '@theme';

export type ReservationScreenParams = {
  reservationId: string;
  sourceStack: 'home' | 'search' | 'orders';
};

const ReservationScreen = ({ route }: any) => {
  const { reservationId } = route.params as ReservationScreenParams;
  const t = useT();
  const insets = useSafeAreaInsets();
  const setReservationData = useReservationStore((state) => state.setReservationData);
  const setCountryCodes = useReservationStore((state) => state.setCountryCodes);
  const resetReservationStore = useReservationStore((state) => state.resetReservationStore);
  const reservationData = useReservationStore((state) => state.reservationData);
  const [acceptedTerms, setAcceptedTerms] = useState<Record<number, boolean>>({});
  const [acceptedToS, setAcceptedToS] = useState(false);
  const isExpired = useReservationStore((state) => state.isExpired);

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
    onError: (error) => {
      logEvent('get_reservation_failed', formatApiErrorParams(error, { reservationId }));
      logBreadcrumb('ReservationScreen: reservation fetch failed', {
        category: 'error',
        level: 'error',
        metadata: { reservationId },
      });
    },
  });

  const countryCodesMutation = useMutation({
    mutationFn: () => getCountryCodes(),
    onSuccess: (data) => {
      setCountryCodes(mapCountryCodes(data as any[]));
    },
    onError: (error) => {
      logEvent('get_country_codes_failed', formatApiErrorParams(error));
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

  if (isLoading || !reservationData) {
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
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        stickyHeaderIndices={[0]}
      >
        <ReservationHeader />
        <ReservationEventDetails />
        <ReservationContactDetails />
        <ReservationTerms
          terms={reservationData.merchantTerms ?? []}
          acceptedTerms={acceptedTerms}
          acceptedToS={acceptedToS}
          onToggleTerm={(id) => setAcceptedTerms((prev) => ({ ...prev, [id]: !prev[id] }))}
          onToggleToS={() => setAcceptedToS((prev) => !prev)}
        />
      </ScrollView>
      <ReservationOrderSummary />
      <ReservationExpired visible={isExpired} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ReservationScreen;
