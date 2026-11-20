import { useRef } from 'react';
import { View } from 'react-native';
import { useT } from '@transifex/react';

import Divider from '@components/Divider';
import { BottomSheetRef } from '@components/BottomSheet';
import SectionRow from '@components/SectionRow';

import EventCancellationPolicySheet from './EventCancellationPolicySheet';
import EventUsefulInfoSheet from './EventUsefulInfoSheet';
import EventFaqsSheet from './EventFaqsSheet';

import { Theme } from '@theme';

const EventInfoSections = () => {
  const t = useT();

  const cancellationSheetRef = useRef<BottomSheetRef>(null);
  const usefulInfoSheetRef = useRef<BottomSheetRef>(null);
  const faqsSheetRef = useRef<BottomSheetRef>(null);

  return (
    <View>
      <SectionRow
        label={t('Ticket cancellation and change policy')}
        icon="ticket"
        onPress={() => cancellationSheetRef.current?.show()}
      />
      <SectionRow
        label={t('Useful information')}
        icon="info"
        onPress={() => usefulInfoSheetRef.current?.show()}
      />
      {/* <SectionRow
        label={t('Frequent questions')}
        icon="faqs"
        onPress={() => faqsSheetRef.current?.show()}
      /> */}
      <Divider color={Theme.colors.grey[600]} />
      <EventCancellationPolicySheet ref={cancellationSheetRef} />
      <EventUsefulInfoSheet ref={usefulInfoSheetRef} />
      <EventFaqsSheet ref={faqsSheetRef} />
    </View>
  );
};

export default EventInfoSections;
