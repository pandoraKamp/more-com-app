import { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import HTMLText from '@components/HTMLText';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

type Props = {
  description?: string;
};

const EventDescriptionSheet = forwardRef<BottomSheetRef, Props>(({ description }, ref) => {
  const t = useT();

  return (
    <BottomSheet ref={ref} title={t('Description')} scrollable>
      <HTMLText html={description ?? ''} />
      <Spacer spacing={24} />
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
