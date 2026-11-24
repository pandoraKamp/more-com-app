import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import HTMLText from '@components/HTMLText';
import { BottomSheetRef } from '@components/BottomSheet';
import EventDescriptionSheet from './EventDescriptionSheet';

import { Theme } from '@theme';

// Same cut-off as the event description in EventDetailsInfo
const DESCRIPTION_MAX_HEIGHT = 160;
const SEE_MORE_THRESHOLD = 160;

type Props = {
  description: string;
  /** Section heading; defaults to "Description". */
  title?: string;
};

/** "Description" section: clipped HTML text with "See more" opening the full text in a sheet (artist bio, venue info). */
const DescriptionSection: React.FC<Props> = ({ description, title }) => {
  const t = useT();
  const [descriptionHeight, setDescriptionHeight] = useState(0);
  const descriptionSheetRef = useRef<BottomSheetRef>(null);

  return (
    <>
      <Spacer spacing={24} />
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionHeaderText}>{title ?? t('Description')}</Text>
      </View>
      <View style={styles.descriptionClip} onLayout={(e) => setDescriptionHeight(e.nativeEvent.layout.height)}>
        <HTMLText html={description} />
      </View>
      <Spacer spacing={8} />
      {descriptionHeight >= SEE_MORE_THRESHOLD ? (
        <Pressable onPress={() => descriptionSheetRef.current?.show()}>
          {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.pressableText}>{t('See more')}</Text>}
        </Pressable>
      ) : null}
      <EventDescriptionSheet ref={descriptionSheetRef} description={description} />
    </>
  );
};

const styles = StyleSheet.create({
  sectionHeader: { paddingBottom: 8 },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  descriptionClip: {
    maxHeight: DESCRIPTION_MAX_HEIGHT,
    overflow: 'hidden',
  },
  pressableText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
});

export default DescriptionSection;
