import { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import Divider from '@components/Divider';
import HTMLText from '@components/HTMLText';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  description?: string;
};

const EventDescriptionSheet = forwardRef<BottomSheetRef, Props>(({ description }, ref) => {
  const t = useT();
  const eventCast = useEventDetailsStore((state) => state.content?.cast);

  return (
    <BottomSheet ref={ref} title={t('Description')} scrollable>
      <HTMLText html={description ?? ''} />
      <Spacer spacing={24} />
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={24} />
      <Text style={styles.sectionHeaderText}>{t('Cast')}</Text>
      <Spacer spacing={8} />
      <HTMLText html={eventCast ?? ''} />
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
});

export default EventDescriptionSheet;
