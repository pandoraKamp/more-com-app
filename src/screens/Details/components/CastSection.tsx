import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Divider from '@components/Divider';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import SectionRow from '@components/SectionRow';
import CastSheet from './CastSheet';
import { BottomSheetRef } from '@components/BottomSheet';
import React from 'react';

type Props = {
  /** Hide the closing divider when the next block (event info rows) already starts with one. */
  hideBottomDivider?: boolean;
};

const CastSection = ({ hideBottomDivider = false }: Props) => {
  const t = useT();
  const ref = React.useRef<BottomSheetRef>(null);

  const handleCastPress = () => {
    ref.current?.show();
  };

  return (
    <View>
      <Spacer spacing={24} />
      <SectionRow label={t('Cast')} icon={'movies'} onPress={handleCastPress} />
      {hideBottomDivider ? null : <Divider />}
      <CastSheet ref={ref} />
    </View>
  );
};

const styles = StyleSheet.create({
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
});

export default CastSection;
