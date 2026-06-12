import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  RefreshControl,
  TouchableWithoutFeedback,
  View,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { useT } from '@transifex/react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionSheetRef } from 'react-native-actions-sheet';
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
import ReservationHeader from './ReservationHeader';
import ReservationEventDetails from './ReservationEventDetails';
import ReservationContactDetails from './ReservationContactDetails';
import ReservationTerms from './ReservationTerms';
import ReservationOrderSummary from './ReservationOrderSummary';
import ReservationExpired from './ReservationExpired';
import ReservationProducts from './ReservationProducts';
import ReservationShipping from './ReservationShipping';
import LoginPrompt from '@screens/Search/LoginPrompt';
import LoaderOverlay from '@components/LoaderOverlay';
import ReservationTicketInformation from './ReservationTicketInformation';
import ReservationBilling from './ReservationBilling';
import ReservationDonations from './ReservationDonations';

import type { ReservationFormValues, ReservationScreenParams, StoreProduct } from '../../types/reservation';
import { Theme } from '@theme';

const ReservationScreen = ({ route }: any) => {
  const { reservationId } = route.params as ReservationScreenParams;
  const t = useT();
  const summaryRef = useRef<ActionSheetRef>(null);
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const loginRef = useRef<ActionSheetRef>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const scrollOffsetRef = useRef(0);
  const { isAuthenticated, login } = useAuthStore();
  const setReservationData = useReservationStore((state) => state.setReservationData);
  const setCountryCodes = useReservationStore((state) => state.setCountryCodes);
  const resetReservationStore = useReservationStore((state) => state.resetReservationStore);
  const reservationData = useReservationStore((state) => state.reservationData);
  const isExpired = useReservationStore((state) => state.isExpired);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const firstName = useUserStore((state) => state.user?.firstName);
  const lastName = useUserStore((state) => state.user?.lastName);
  const emailAddress = useUserStore((state) => state.user?.email);
  const phoneNumber = useUserStore((state) => state.user?.phonenumber);

  const form = useForm<ReservationFormValues>({
    mode: 'all',
    defaultValues: {
      phonenumber: phoneNumber || '',
      email: emailAddress || '',
      firstName: firstName || '',
      lastName: lastName || '',
      countryCode: null,
      deliveryMethodId: null,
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
    countryCodesMutation.mutate();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAllData();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchAllData();
    logScreenView('ReservationScreen', { reservation_id: reservationId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  const isLoading = reservationMutation.isPending || countryCodesMutation.isPending;
  const isError = reservationMutation.isError;

  const handlePressLogin = async () => {
    setIsLoggingIn(true);
    await login().finally(() => {
      setIsLoggingIn(false);
      // Allow navigation and navigate to the reservation page
      loginRef.current?.hide();
    });
  };

  const handleGuestPress = async () => {
    // Allow navigation and navigate to the reservation page
    loginRef.current?.hide();
  };

  const onDropdownOpen = (dropdownBottomY: number) => {
    const visibleBottom = screenHeight - 120;
    if (dropdownBottomY > visibleBottom) {
      scrollViewRef.current?.scrollTo({
        y: scrollOffsetRef.current + (dropdownBottomY - visibleBottom) + 16,
        animated: true,
      });
    }
  };

  return (
    <>
      {isLoading || !reservationData ? (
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
            <ReservationHeader />
            <ScrollView
              ref={scrollViewRef}
              contentContainerStyle={{ paddingBottom: 16 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              onScroll={(e) => {
                scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
              }}
              scrollEventThrottle={16}
            >
              <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
                <View>
                  <ReservationEventDetails />
                  <ReservationContactDetails onDropdownOpen={(dropdownBottomY) => onDropdownOpen(dropdownBottomY)} />
                  <ReservationTicketInformation />
                  <ReservationProducts />
                  <ReservationShipping />
                  <ReservationDonations />
                  <ReservationBilling />
                  <ReservationTerms />
                  <View style={{ height: 200 }} />
                </View>
              </TouchableWithoutFeedback>
            </ScrollView>
            <ReservationOrderSummary ref={summaryRef} />
            <ReservationExpired visible={isExpired} />
          </View>
        </FormProvider>
      )}
      <LoginPrompt ref={loginRef} onPrimaryPress={handlePressLogin} onSecondaryPress={handleGuestPress} />
      <LoaderOverlay visible={isLoggingIn} />
    </>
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
