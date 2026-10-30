import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import { THUMB_SIZE } from '../helpers/floorplanHelper';
import type { Floorplan, SectionOffer } from '../../../types/ticketing';
import type { SeatOverview } from '../../../utils/tellerParser';
import OfferThumbnail from './OfferThumbnail';

type OfferRowProps = {
  offer: SectionOffer;
  currencySymbol: string;
  reserving: boolean;
  floorplan: Floorplan | null;
  seatOverview: SeatOverview | null;
  imageSize: { width: number; height: number } | null;
  floorplanImageUrl: string | null;
  onPress: () => void;
};

const SectionOfferRow: React.FC<OfferRowProps> = ({
  offer,
  currencySymbol,
  reserving,
  floorplan,
  seatOverview,
  imageSize,
  floorplanImageUrl,
  onPress,
}) => {
  const t = useT();
  const availableDiscounts = offer.zoneSection.discounts.filter((d) => !d.isSoldOut);
  const isSoldOut = offer.zoneSection.availableSeats === 0 || availableDiscounts.length === 0;

  return (
    <View style={[styles.offerRow, isSoldOut && styles.offerRowSoldOut]}>
      <TouchableOpacity
        style={styles.offerRowInner}
        onPress={onPress}
        disabled={reserving || isSoldOut}
        activeOpacity={0.7}
      >
        <OfferThumbnail
          offer={offer}
          floorplan={floorplan}
          seatOverview={seatOverview}
          imageSize={imageSize}
          floorplanImageUrl={floorplanImageUrl}
        />
        <View style={styles.offerInfo}>
          <Text style={[styles.offerZone, isSoldOut && styles.textMuted]}>{offer.zone.name}</Text>
          {isSoldOut && <Text style={styles.soldOutLabel}>{t('Sold out')}</Text>}
        </View>
        <Text style={[styles.offerPrice, isSoldOut && styles.textMuted]}>
          {offer.zone.priceRange || (offer.price > 0 ? `${offer.price.toFixed(0)}${currencySymbol}` : t('Free'))}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const PURPLE = Theme.colors.purple[500];
const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_MUTED = Theme.colors.grey[600];
const BORDER = Theme.colors.grey[700];

const styles = StyleSheet.create({
  offerRow: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },
  offerRowSoldOut: { opacity: 0.5 },
  offerRowInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  offerInfo: { flex: 1 },
  offerZone: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  soldOutLabel: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_MUTED,
    marginTop: 2,
  },
  offerPrice: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  textMuted: { color: TEXT_MUTED },
  discountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    paddingLeft: 16 + THUMB_SIZE + 10,
    backgroundColor: Theme.colors.grey[100],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
  },
  discountName: {
    flex: 1,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_PRIMARY,
    marginRight: 8,
  },
  discountPrice: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
  },
});

export default SectionOfferRow;
