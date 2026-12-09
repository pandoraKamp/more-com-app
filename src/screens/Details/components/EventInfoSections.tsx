import { useRef } from 'react';
import { View } from 'react-native';
import { useT } from '@transifex/react';

import Divider from '@components/Divider';
import { BottomSheetRef } from '@components/BottomSheet';
import SectionRow from '@components/SectionRow';
import { useEventDetailsStore } from '@store';

import EventCancellationPolicySheet from './EventCancellationPolicySheet';
import EventUsefulInfoSheet from './EventUsefulInfoSheet';
import EventFaqsSheet from './EventFaqsSheet';
import EventOrganizerSheet from './EventOrganizerSheet';

import { Theme } from '@theme';

const EventInfoSections = () => {
  const t = useT();

  const cancellationSheetRef = useRef<BottomSheetRef>(null);
  const usefulInfoSheetRef = useRef<BottomSheetRef>(null);
  const faqsSheetRef = useRef<BottomSheetRef>(null);
  const organizerSheetRef = useRef<BottomSheetRef>(null);
  // Nothing to show until getProducers returns someone
  const hasOrganizers = useEventDetailsStore((state) => state.organizers.length > 0);

  return (
    <View>
      <SectionRow
        label={t('Ticket cancellation and change policy')}
        icon="ticket"
        onPress={() => cancellationSheetRef.current?.show()}
      />
      <SectionRow label={t('Useful information')} icon="info" onPress={() => usefulInfoSheetRef.current?.show()} />
      {hasOrganizers ? (
        <SectionRow label={t('Organiser')} icon="organizers" onPress={() => organizerSheetRef.current?.show()} />
      ) : null}
      {/* <SectionRow
        label={t('Frequent questions')}
        icon="faqs"
        onPress={() => faqsSheetRef.current?.show()}
      /> */}
      <Divider color={Theme.colors.grey[600]} />
      <EventCancellationPolicySheet ref={cancellationSheetRef} />
      <EventUsefulInfoSheet ref={usefulInfoSheetRef} />
      <EventFaqsSheet ref={faqsSheetRef} />
      <EventOrganizerSheet ref={organizerSheetRef} />
    </View>
  );
};

export default EventInfoSections;
