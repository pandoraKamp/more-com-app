import { useCallback, useRef, useState } from 'react';
import { ActionSheetRef } from 'react-native-actions-sheet';
import { Keyboard, KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, TouchableWithoutFeedback, View } from 'react-native';

import { getReservation } from '@api';
import { useReservationStore } from '@store';
import { mapReservationData, mapReservationProducts } from '../../mappings/getReservation';
import { useScrollToFirstError } from './useScrollToFirstError';

import ReservationHeader from './ReservationHeader';
import ReservationEventDetails from './ReservationEventDetails';
import ReservationContactDetails from './ReservationContactDetails';
import ReservationTicketInformation from './ReservationTicketInformation';
import ReservationProducts from './ReservationProducts';
import ReservationShipping from './ReservationShipping';
import ReservationDonations from './ReservationDonations';
import ReservationBilling from './ReservationBilling';
import ReservationTerms from './ReservationTerms';
import ReservationOrderSummary from './ReservationOrderSummary';
import ReservationExpired from './ReservationExpired';

type ReservationFormProps = {
  summaryRef: React.RefObject<ActionSheetRef | null>;
  screenHeight: number;
};

// Inner component — must live inside FormProvider so useScrollToFirstError can call useFormContext
const ReservationForm = ({ summaryRef, screenHeight }: ReservationFormProps) => {
  const { scrollViewRef, ticketInfoRef, scrollToFirstError } = useScrollToFirstError();
  const scrollOffsetRef = useRef(0);
  const isExpired = useReservationStore((state) => state.isExpired);
  const reservationId = useReservationStore((state) => state.reservationId);
  const refreshReservationData = useReservationStore((state) => state.refreshReservationData);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    if (!reservationId) return;
    setIsRefreshing(true);
    try {
      const response = await getReservation(reservationId);
      const raw = (response as any).data ?? response;
      const data = mapReservationData(raw);
      const freshProducts = mapReservationProducts(raw.products ?? raw.Products ?? []);
      refreshReservationData(data, freshProducts);
    } finally {
      setIsRefreshing(false);
    }
  }, [reservationId, refreshReservationData]);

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
    <View style={styles.container}>
      <ReservationHeader />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'android' ? 'height' : undefined}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={{ paddingBottom: 16 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />}
          onScroll={(e) => {
            scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
            <View>
              <ReservationEventDetails />
              <ReservationContactDetails onDropdownOpen={onDropdownOpen} />
              <ReservationTicketInformation ref={ticketInfoRef} />
              <ReservationProducts />
              <ReservationShipping />
              <ReservationDonations />
              <ReservationBilling />
              <ReservationTerms />
              <View style={{ height: 200 }} />
            </View>
          </TouchableWithoutFeedback>
        </ScrollView>
      </KeyboardAvoidingView>
      <ReservationOrderSummary ref={summaryRef} onScrollToFirstError={scrollToFirstError} />
      <ReservationExpired visible={isExpired} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default ReservationForm;
