import { BottomSheetRef } from '@components/BottomSheet';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';

import { useReservationStore } from '@store';
import { useScrollToFirstError } from './useScrollToFirstError';
import { useReservationFieldContext } from './ReservationFieldContext';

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

const ReservationForm = ({ summaryRef }: ReservationFormProps) => {
  const { scrollViewRef, ticketInfoRef, scrollToFirstError } = useScrollToFirstError();
  const { kaScrollViewRef } = useReservationFieldContext();
  const isExpired = useReservationStore((state) => state.isExpired);

  const scrollProps = {
    style: { flex: 1 },
    contentContainerStyle: { paddingBottom: 16 },
    showsVerticalScrollIndicator: false,
    keyboardShouldPersistTaps: 'handled' as const,
    keyboardDismissMode: 'on-drag' as const,
  };

  const content = (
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
  );

  return (
    <View style={styles.container}>
      <ReservationHeader />
      {Platform.OS === 'ios' ? (
        <ScrollView
          ref={scrollViewRef}
          {...scrollProps}
          automaticallyAdjustKeyboardInsets={true}
        >
          {content}
        </ScrollView>
      ) : (
        <KeyboardAwareScrollView
          ref={kaScrollViewRef}
          innerRef={(ref) => { scrollViewRef.current = ref; }}
          {...scrollProps}
          enableOnAndroid
          extraScrollHeight={20}
          enableResetScrollToCoords={false}
        >
          {content}
        </KeyboardAwareScrollView>
      )}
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
