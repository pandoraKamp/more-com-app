import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Divider from '@components/Divider';
import { BottomSheetRef } from '@components/BottomSheet';
import { MoreIcons } from '@components/icons';

import EventCancellationPolicySheet from './EventCancellationPolicySheet';
import EventUsefulInfoSheet from './EventUsefulInfoSheet';
import EventFaqsSheet from './EventFaqsSheet';

import { Theme } from '@theme';

const SectionRow = ({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: React.ComponentProps<typeof MoreIcons>['name'];
  onPress: () => void;
}) => (
  <>
    <Divider color={Theme.colors.grey[600]} />
    <Pressable style={styles.row} onPress={onPress}>
      <Text style={styles.label}>{label}</Text>
      <MoreIcons name={icon} size={24} />
    </Pressable>
  </>
);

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

const styles = StyleSheet.create({
  row: {
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
});

export default EventInfoSections;
