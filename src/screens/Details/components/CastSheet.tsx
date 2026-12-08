import { forwardRef } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import { useEventDetailsStore } from '@store';

import BottomSheet, { BottomSheetRef } from '@components/BottomSheet';
import HTMLText from '@components/HTMLText';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';

// Stable reference: an inline object would rebuild RenderHTML's engine on every render
const CAST_TAGS_STYLES = { p: { marginTop: 0, marginBottom: 4 } };

const CastSheet = forwardRef<BottomSheetRef>((_, ref) => {
  const t = useT();
  const eventCast = useEventDetailsStore((state) => state.content?.cast);

  return (
    <BottomSheet ref={ref} title={t('Cast')} scrollable>
      <HTMLText
        html={eventCast ?? ''}
        tagsStyles={CAST_TAGS_STYLES}
      />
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

export default CastSheet;
