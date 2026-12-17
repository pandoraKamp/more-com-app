import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';

const VISIBLE_MS = 3000;
const FADE_MS = 200;

type Props = {
  /** Each increase shows the tooltip for 3s (0 = never shown yet). */
  nonce: number;
  /** Distance from the bottom of the screen (above the cart bar). */
  bottom: number;
};

/**
 * "Seat left empty" warning above the cart bar. Deliberately doesn't say which seat:
 * the seat itself is marked on the grid.
 */
const OrphanSeatTooltip: React.FC<Props> = ({ nonce, bottom }) => {
  const t = useT();
  const opacity = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(false);
  // The nonce at mount was already shown (or never meant to be): SectionPickerCart
  // unmounts this while the cart is open, and closing the cart must not replay it.
  const shownNonce = useRef(nonce);

  useEffect(() => {
    if (nonce === shownNonce.current) return;
    shownNonce.current = nonce;
    setVisible(true);
    Animated.timing(opacity, { toValue: 1, duration: FADE_MS, useNativeDriver: true }).start();
    const hide = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: FADE_MS, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setVisible(false);
      });
    }, VISIBLE_MS);
    return () => clearTimeout(hide);
  }, [nonce, opacity]);

  if (!visible) return null;

  return (
    <Animated.View style={[styles.tooltip, { bottom, opacity }]} pointerEvents="none" accessibilityRole="alert">
      <Text style={styles.title}>{t('Seat left empty')}</Text>
      <Text style={styles.message}>{t('You left one seat empty. Move your selection so that no gap is left.')}</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  tooltip: {
    position: 'absolute',
    right: 16,
    // Above the floating controls (FloatAboveDrawer uses zIndex 10/20), e.g. the floorplan thumbnail
    zIndex: 30,
    maxWidth: 300,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.red[500],
    backgroundColor: Theme.colors.red[50],
    gap: 4,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
  message: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    lineHeight: 22,
  },
});

export default OrphanSeatTooltip;
