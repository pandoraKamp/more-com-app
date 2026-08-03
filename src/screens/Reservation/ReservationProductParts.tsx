import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import { TAG_CONFIG, type PriceDisplay, type TagKind } from './reservationProductHelpers';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';

export const TagBadge = ({ kind }: { kind: TagKind }) => {
  const t = useT();
  const { bg, color, label } = TAG_CONFIG[kind];
  return (
    <View style={[styles.tag, { backgroundColor: bg }]}>
      <Text style={[styles.tagText, { color }]}>{t(label)}</Text>
    </View>
  );
};

export const PriceRow = ({ display, currency }: { display: PriceDisplay; currency: string }) => {
  const t = useT();

  if (display.kind === 'from') {
    return (
      <Text style={styles.priceLabel}>
        {t('From ')}{`${display.lowest}${currency}`}
      </Text>
    );
  }

  if (display.kind === 'discount') {
    return (
      <View style={styles.priceRow}>
        <Text style={styles.originalPrice}>{`${display.original}${currency}`}</Text>
        <Spacer spacing={4} horizontal />
        <Text style={styles.priceLabel}>{`${display.discounted}${currency}`}</Text>
      </View>
    );
  }

  return <Text style={styles.priceLabel}>{`${display.price}${currency}`}</Text>;
};

// ─── Shared styles ────────────────────────────────────────────────────────────

export const productPartStyles = StyleSheet.create({
  tagStack: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    gap: 4,
    flexWrap: 'wrap',
  },
  productName: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
});

const styles = StyleSheet.create({
  tag: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center'
  },
  tagText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
    lineHeight: Theme.fonts.fontSize.body2
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priceLabel: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    includeFontPadding: false,
  },
  originalPrice: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    textDecorationLine: 'line-through',
  },
});
