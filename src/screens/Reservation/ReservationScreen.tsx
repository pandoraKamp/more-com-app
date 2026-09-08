import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetRef } from '@components/BottomSheet';

import { getReservation, getCountryCodes } from '@api';
import { logEvent, formatApiErrorParams } from '../../helpers/analyticsHelper';
import { logBreadcrumb, logScreenView } from '../../helpers/breadcrumbs';
import {
  mapReservationData,
  mapReservationProducts,
  mapReservationTickets,
  mapCountryCodes,
  initTicketPersonData,
} from '../../mappings/getReservation';
import { useAuthStore, useReservationStore, useUserStore } from '@store';

import ReservationSkeleton from './ReservationSkeleton';
import ErrorScreen from '@components/errorHandling/ErrorScreen';
import ReservationLogin from './ReservationLoginPrompt';
import ReservationExpired from './ReservationExpired';
import { ReservationFieldProvider } from './ReservationFieldContext';
import ReservationFormProvider from './ReservationFormProvider';

import type { ReservationScreenParams, StoreProduct } from '../../types/reservation';

const ReservationScreenContent = ({ route }: any) => {
  const { reservationId } = route.params as ReservationScreenParams;
  const t = useT();
  const summaryRef = useRef<BottomSheetRef>(null);
  const insets = useSafeAreaInsets();
  const loginRef = useRef<BottomSheetRef>(null);
  const { isAuthenticated, login } = useAuthStore();
  const setReservationData = useReservationStore((state) => state.setReservationData);
  const setIsExpired = useReservationStore((state) => state.setIsExpired);
  const isExpired = useReservationStore((state) => state.isExpired);
  const setCountryCodes = useReservationStore((state) => state.setCountryCodes);
  const resetReservationStore = useReservationStore((state) => state.resetReservationStore);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);
  const user = useUserStore((state) => state.user);
  const isUserLoading = useUserStore((state) => state.isUserLoading);

  const reservationMutation = useMutation({
    mutationFn: () => {
      return getReservation(reservationId);
    },
    onSuccess: (response) => {
      setHasFetched(true);
      const raw: any = response.data;
      const data = mapReservationData(raw);
      const products = mapReservationProducts(raw.products ?? raw.Products ?? []) as StoreProduct[];
      const tickets = mapReservationTickets(raw.tickets ?? raw.Tickets ?? []);
      const ticketPersonData = initTicketPersonData(tickets);
      setReservationData(data, products, tickets, ticketPersonData);
      const isCanceled = data.status === 'Canceled';
      const isExpiredByTime = !!data.expiresAt && new Date(data.expiresAt).getTime() < Date.now();
      const hasNoTickets = tickets.length === 0;
      if (isCanceled || isExpiredByTime || hasNoTickets) {
        setIsExpired(true);
      }
    },
    onError: (error) => {
      setHasFetched(true);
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
    if (useReservationStore.getState().countryCodes.length === 0) countryCodesMutation.mutate();
  }, []);

  useEffect(() => {
    resetReservationStore();
    setHasFetched(false);
    fetchAllData();
    logScreenView('ReservationScreen', { reservation_id: reservationId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationId]);

  useEffect(() => {
    const storeIsExpired = useReservationStore.getState().isExpired;
    if (!isAuthenticated && reservationMutation.isSuccess && !storeIsExpired) {
      loginRef.current?.show();
    }
  }, [isAuthenticated, reservationMutation.isSuccess]);

  useEffect(() => {
    return () => {
      resetReservationStore();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (isLoggingIn && user) {
      setIsLoggingIn(false);
    }
  }, [isLoggingIn, user]);

  const isLoading = !hasFetched || reservationMutation.isPending;
  const isError = reservationMutation.isError;

  const handlePressLogin = async () => {
    loginRef.current?.hide();
    setIsLoggingIn(true);
    await login()
      .then((loginResult) => {
        if (!loginResult) {
          loginRef.current?.show();
        }
        setIsLoggingIn(false);
      })
  };

  const handleGuestPress = async () => {
    loginRef.current?.hide();
  };
  return (
    <>
      {isLoading || isLoggingIn || isUserLoading ? (
        <ReservationSkeleton />
      ) : isError ? (
        <ErrorScreen
          onPressTryAgain={fetchAllData}
          label={t('Try again')}
          title={t('Oops! Something went wrong.')}
          subtitle={t('Try again in a few seconds or check your connection.')}
        />
      ) : (
        <ReservationFormProvider
          key={isAuthenticated ? 'auth' : 'guest'}
          user={user}
          summaryRef={summaryRef}
          insets={insets}
        />
      )}
      <ReservationLogin ref={loginRef} onPrimaryPress={handlePressLogin} onSecondaryPress={handleGuestPress} />
      <ReservationExpired visible={isExpired} />
    </>
  );
};

const ReservationScreen = ({ route }: any) => (
  <ReservationFieldProvider>
    <ReservationScreenContent route={route} />
  </ReservationFieldProvider>
);

export default ReservationScreen;
