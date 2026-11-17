import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';
import { useReservationStore } from '@store';

import OfferThumbnail from './OfferThumbnail';

import { THUMB_SIZE } from '../helpers/floorplanHelper';
import type { Floorplan, SectionOffer } from '../../../types/ticketing';
import type { SeatOverview } from '../../../utils/tellerParser';
import { Theme } from '@theme';

type OfferRowProps = {
  offer: SectionOffer;
  hasTwoLevelFloorplan: boolean;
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
  hasTwoLevelFloorplan,
  currencySymbol,
  reserving,
  floorplan,
  seatOverview,
  imageSize,
  floorplanImageUrl,
  onPress,
}) => {
  const t = useT();
  const activatedCoupon = useReservationStore((s) => s.activatedCoupon);
  const availableDiscounts = offer.zoneSection.discounts.filter((d) => !d.isSoldOut);
  const isSoldOut = offer.zoneSection.availableSeats === 0 || availableDiscounts.length === 0;
  const isCouponZone = offer.zoneSection.discounts.some((d) => d.isCouponCampaign);

  const isLimitedTickets = (() => {
    if (isSoldOut || !seatOverview) return false;
    const zoneSeats = seatOverview.seats.filter((s) => s.zoneId === offer.zone.id && s.status !== 'na');
    if (zoneSeats.length === 0) return false;
    const availablePct = (zoneSeats.filter((s) => s.status === 'available').length / zoneSeats.length) * 100;
    return availablePct < 50;
  })();
  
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
          {hasTwoLevelFloorplan ? (
            <Text style={[styles.sectionName, isSoldOut && styles.textMuted]}>{offer.section.name}</Text>
          ) : null}
        </View>
        <View style={styles.priceColumn}>
          <Text style={[styles.offerPrice, isSoldOut && styles.textMuted]}>
            {offer.zone.priceRange || (offer.price > 0 ? `${offer.price.toFixed(0)}${currencySymbol}` : t('Free'))}
          </Text>
          {isCouponZone && activatedCoupon ? (
            <Text style={styles.couponBadge} numberOfLines={1}>
              {activatedCoupon}
            </Text>
          ) : null}
          {isLimitedTickets ? (
            <Text style={styles.limitedBadge}>{t('Limited Tickets')}</Text>
          ) : null}
        </View>
      </TouchableOpacity>
    </View>
  );
};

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
  sectionName: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
    marginTop: 2,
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
  priceColumn: { alignItems: 'flex-end', maxWidth: 200 },
  limitedBadge: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
    backgroundColor: Theme.colors.orange[500],
    padding: 4,
    borderRadius: 4,
    marginTop: 2,
  },
  couponBadge: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.purple[500],
    backgroundColor: Theme.colors.purple[50],
    padding: 4,
    borderRadius: 4,
    marginTop: 2,
    maxWidth: 200,
  },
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
