import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { isDomElement, isDomText } from 'react-native-render-html';
import type { DomVisitorCallbacks, Element, Node } from 'react-native-render-html';

import Spacer from '@components/Spacer';
import HTMLText from '@components/HTMLText';
import { BottomSheetRef } from '@components/BottomSheet';
import EventDescriptionSheet from './EventDescriptionSheet';

import { Theme } from '@theme';

// Same cut-off as the event description in EventDetailsInfo
const DESCRIPTION_MAX_HEIGHT = 160;
const SEE_MORE_THRESHOLD = 160;

/** Last element among `nodes`, skipping trailing whitespace-only text. */
const lastElement = (nodes: Node[]): Element | null => {
  for (let i = nodes.length - 1; i >= 0; i--) {
    const node = nodes[i];
    if (isDomElement(node)) return node;
    if (isDomText(node) && node.data.trim()) return null;
  }
  return null;
};

/**
 * Drops the bottom margin of the trailing block(s) (e.g. the last <p>'s 12px), so the section
 * ends at the text and the next section's spacing is exact.
 */
const trimTrailingMargin: DomVisitorCallbacks = {
  onDocument: (document) => {
    let el = lastElement(document.children);
    while (el) {
      el.attribs.style = `${el.attribs.style ? `${el.attribs.style};` : ''}margin-bottom:0`;
      el = lastElement(el.children);
    }
  },
};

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
        <HTMLText html={description} domVisitors={trimTrailingMargin} />
      </View>
      {descriptionHeight >= SEE_MORE_THRESHOLD ? (
        <>
          <Spacer spacing={8} />
          <Pressable onPress={() => descriptionSheetRef.current?.show()}>
            {({ pressed }) => <Text style={pressed ? styles.pressedText : styles.pressableText}>{t('See more')}</Text>}
          </Pressable>
        </>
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
