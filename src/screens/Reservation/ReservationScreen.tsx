import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomSheetRef } from '@components/BottomSheet';
import { useForm, FormProvider } from 'react-hook-form';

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
import { ReservationFieldProvider } from './ReservationFieldContext';
import ReservationForm from './ReservationForm';

import type { ReservationFormValues, ReservationScreenParams, StoreProduct } from '../../types/reservation';
import { DeliveryMethod } from '../../types/reservation';
import { Theme } from '@theme';

const ReservationScreenContent = ({ route }: any) => {
  const { reservationId } = route.params as ReservationScreenParams;
  const t = useT();
  const summaryRef = useRef<BottomSheetRef>(null);
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const loginRef = useRef<BottomSheetRef>(null);
  const { isAuthenticated, login } = useAuthStore();
  const setReservationData = useReservationStore((state) => state.setReservationData);
  const setCountryCodes = useReservationStore((state) => state.setCountryCodes);
  const resetReservationStore = useReservationStore((state) => state.resetReservationStore);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const user = useUserStore((state) => state.user);
  const firstName = useUserStore((state) => state.user?.firstName);
  const lastName = useUserStore((state) => state.user?.lastName);
  const emailAddress = useUserStore((state) => state.user?.email);
  const phoneNumber = useUserStore((state) => state.user?.phonenumber);
  const [prefix, number] = phoneNumber ? phoneNumber.split(' ') : ['', ''];

  const form = useForm<ReservationFormValues>({
    mode: 'onBlur',
    defaultValues: {
      phonenumber: number || '',
      email: emailAddress || '',
      firstName: firstName || '',
      lastName: lastName || '',
      countryCode: prefix || '30',
      deliveryMethodId: null as unknown as DeliveryMethod,
      shippingStreet: '',
      shippingNumber: '',
      shippingPostcode: '',
      shippingArea: '',
      shippingCity: '',
      shippingCountry: '',
      billing: {
        type: 'receipt',
        vatNumber: '',
        companyName: '',
        business: '',
        taxOffice: '',
        address: '',
        city: '',
        postalCode: '',
        country: '',
      },
      acceptedToS: false,
      acceptedReceiveUpdates: false,
      merchantTerms: {},
    },
  });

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
    if (useReservationStore.getState().countryCodes.length === 0) countryCodesMutation.mutate();
  }, []);

  useEffect(() => {
    resetReservationStore();
    fetchAllData();
    logScreenView('ReservationScreen', { reservation_id: reservationId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationId]);

  useEffect(() => {
    if (!isAuthenticated) {
      loginRef.current?.show();
    }
  }, [isAuthenticated, loginRef]);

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

  const isLoading = reservationMutation.isPending;
  const isError = reservationMutation.isError;

  const handlePressLogin = async () => {
    setIsLoggingIn(true);
    await login().then(() => {
      loginRef.current?.hide();
      loginPendingRef.current = false;
      if (useUserStore.getState().user) {
        setIsLoggingIn(false);
      }
    });
  };

  const handleGuestPress = async () => {
    loginRef.current?.hide();
  };

  return (
    <>
      {isLoading || isLoggingIn ? (
        <ReservationSkeleton />
      ) : isError ? (
        <ErrorScreen
          onPressTryAgain={fetchAllData}
          label={t('Try again')}
          title={t('Oops! Something went wrong.')}
          subtitle={t('Try again in a few seconds or check your connection.')}
        />
      ) : (
        <FormProvider {...form}>
          <View style={[styles.container, { paddingTop: insets.top }]}>
            <ReservationForm
              summaryRef={summaryRef}
              screenHeight={screenHeight}
            />
          </View>
        </FormProvider>
      )}
      <ReservationLogin ref={loginRef} onPrimaryPress={handlePressLogin} onSecondaryPress={handleGuestPress} />
    </>
  );
};

const ReservationScreen = ({ route }: any) => (
  <ReservationFieldProvider>
    <ReservationScreenContent route={route} />
  </ReservationFieldProvider>
);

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
