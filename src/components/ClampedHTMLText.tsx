import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import type { NativeSyntheticEvent, TextLayoutEventData, TextProps } from 'react-native';
import type { RenderHTMLProps } from 'react-native-render-html';

import HTMLText from '@components/HTMLText';

type Props = {
  html: string;
  /** Upper bound for the collapsed height; the real clip snaps up to the last line that fully fits. */
  maxHeight: number;
  domVisitors?: RenderHTMLProps['domVisitors'];
  /** Called when the content starts/stops overflowing the clip (show/hide "See more"). */
  onOverflowChange?: (isOverflowing: boolean) => void;
};

/** Sub-pixel slack for layout rounding. */
const EPSILON = 1;

/**
 * Measures and clips one `html`. Keyed by html/maxHeight in the wrapper below, so new content
 * starts from a fresh instance instead of clearing measurements in an effect (which could run
 * after the texts had already reported their lines and wipe them).
 */
const ClampedHTMLTextInner: React.FC<Props> = ({ html, maxHeight, domVisitors, onOverflowChange }) => {
  const containerRef = useRef<View>(null);
  const lineBottomsByText = useRef(new Map<object, number[]>());
  const frame = useRef<number | null>(null);
  const [clipHeight, setClipHeight] = useState(maxHeight);
  // Bottom of the lowest measured line — content height as far as text is concerned
  const [textBottom, setTextBottom] = useState(0);
  const [layoutHeight, setLayoutHeight] = useState(0);

  const recomputeClip = useCallback(() => {
    if (frame.current != null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      let lastFullLineBottom = 0;
      let lowestBottom = 0;
      lineBottomsByText.current.forEach((bottoms) => {
        bottoms.forEach((bottom) => {
          if (bottom > lowestBottom) lowestBottom = bottom;
          if (bottom <= maxHeight + EPSILON && bottom > lastFullLineBottom) lastFullLineBottom = bottom;
        });
      });
      // No text line fits (e.g. content starts with an image): fall back to the plain cut
      setClipHeight(lastFullLineBottom > 0 ? lastFullLineBottom : maxHeight);
      setTextBottom(lowestBottom);
    });
  }, [maxHeight]);

  useEffect(
    () => () => {
      if (frame.current != null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  const onTextLayout = useCallback(
    (e: NativeSyntheticEvent<TextLayoutEventData>) => {
      const textNode = e.currentTarget as unknown as View;
      const container = containerRef.current;
      const { lines } = e.nativeEvent;
      if (!textNode?.measureLayout || !container) return;
      textNode.measureLayout(
        container,
        (_x, y) => {
          lineBottomsByText.current.set(
            textNode,
            lines.map((line) => y + line.y + line.height),
          );
          recomputeClip();
        },
        () => {},
      );
    },
    [recomputeClip],
  );

  // Stable object so RenderHTML doesn't re-render on every clip update
  const defaultTextProps = useMemo<TextProps>(() => ({ onTextLayout }), [onTextLayout]);

  // Content that fits within maxHeight never overflows. The snapped clipHeight can sit a few px
  // above the container's bottom (trailing margins/padding below the last line), so the
  // container height must be compared against maxHeight, not the snapped clip.
  const fitsEntirely = layoutHeight > 0 && layoutHeight <= maxHeight + EPSILON;
  // Either signal is enough: hidden text lines, or (non-text) content taller than maxHeight
  const isOverflowing = !fitsEntirely && (textBottom > clipHeight + EPSILON || layoutHeight > maxHeight + EPSILON);
  useEffect(() => {
    onOverflowChange?.(isOverflowing);
  }, [isOverflowing, onOverflowChange]);

  // A non-scrolling ScrollView as the clip: Yoga measures a scroll container's children with
  // unbounded height, whereas a plain View with maxHeight squeezes them to it — the text would
  // then only lay out (and report) the lines that fit, hiding the overflow.
  return (
    <ScrollView
      style={{ maxHeight: fitsEntirely ? maxHeight : clipHeight }}
      scrollEnabled={false}
      showsVerticalScrollIndicator={false}
    >
      <View ref={containerRef} onLayout={(e) => setLayoutHeight(e.nativeEvent.layout.height)}>
        <HTMLText html={html} domVisitors={domVisitors} defaultTextProps={defaultTextProps} />
      </View>
    </ScrollView>
  );
};

/**
 * HTML text clipped to `maxHeight`, but never through the middle of a line.
 *
 * A fixed max height only lines up with the text when every block sits on the same line grid.
 * Paragraph margins and empty lines (<p>&nbsp;</p>, <br>) shift the grid, so the cut can land
 * mid-line. Instead, every rendered text block reports its lines (onTextLayout) and its offset
 * inside the content; the clip height becomes the bottom of the lowest line that ends within
 * `maxHeight`.
 */
const ClampedHTMLText: React.FC<Props> = (props) => (
  <ClampedHTMLTextInner key={`${props.maxHeight}:${props.html}`} {...props} />
);

export default ClampedHTMLText;
