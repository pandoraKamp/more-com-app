import { BottomSheetRef } from '@components/BottomSheet';
import { ScrollView, StyleSheet, View } from 'react-native';

import { useReservationStore } from '@store';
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
  summaryRef: React.RefObject<BottomSheetRef | null>;
};

// Inner component — must live inside FormProvider so useScrollToFirstError can call useFormContext
const ReservationForm = ({ summaryRef }: ReservationFormProps) => {
  const { scrollViewRef, ticketInfoRef, scrollToFirstError } = useScrollToFirstError();
  const isExpired = useReservationStore((state) => state.isExpired);

  return (
    <View style={styles.container}>
      <ReservationHeader />
      <ScrollView
        ref={scrollViewRef}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets={true}
      >
        <View>
          <ReservationEventDetails />
          <ReservationContactDetails />
          <ReservationTicketInformation ref={ticketInfoRef} />
          <ReservationProducts />
          <ReservationShipping />
          <ReservationDonations />
          <ReservationBilling />
          <ReservationTerms />
          <View style={{ height: 200 }} />
        </View>
      </ScrollView>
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
