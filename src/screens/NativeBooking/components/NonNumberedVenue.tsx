import React, { useMemo } from 'react';
import {
  View, Text, TouchableOpacity, FlatList, StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Theme } from '@theme';
import type { EventAvailability, SectionOffer } from '../../../types/ticketing';
import CartBottomSheet from './CartBottomSheet';

type Props = {
  offers: SectionOffer[];
  quantities: Record<string, number>;
  setQuantities: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  maxQuantity: number;
  availability: EventAvailability;
  onSubmit: () => void;
  reserving: boolean;
};

type ZoneGroup = {
  zoneId: number;
  zoneName: string;
  colorHex: string;
  isSoldOut: boolean;
  hasFewSeats: boolean;
  offers: SectionOffer[];
};

const FEW_SEATS_THRESHOLD = 10;

function groupByZone(offers: SectionOffer[]): ZoneGroup[] {
  const map = new Map<number, ZoneGroup>();
  for (const offer of offers) {
    if (!map.has(offer.zone.id)) {
      map.set(offer.zone.id, {
        zoneId: offer.zone.id,
        zoneName: offer.zone.name,
        colorHex: offer.zone.colorHex,
        isSoldOut: false,
        hasFewSeats: false,
        offers: [],
      });
    }
    const group = map.get(offer.zone.id)!;
    group.offers.push(offer);
    if (!offer.discount.isSoldOut) {
      if (offer.zoneSection.availableSeats > 0 && offer.zoneSection.availableSeats <= FEW_SEATS_THRESHOLD) {
        group.hasFewSeats = true;
      }
    }
  }
  // Mark zone as sold out only if every offer is sold out
  for (const group of map.values()) {
    group.isSoldOut = group.offers.every((o) => o.discount.isSoldOut);
  }
  return [...map.values()];
}

// ─── Zone header ─────────────────────────────────────────────────────────────

type ZoneHeaderProps = { group: ZoneGroup };
const ZoneHeader: React.FC<ZoneHeaderProps> = ({ group }) => (
  <View style={[styles.zoneHeader, { borderLeftColor: group.colorHex }]}>
    <Text style={styles.zoneName}>{group.zoneName}</Text>
    {group.isSoldOut && (
      <View style={styles.soldOutBadge}><Text style={styles.badgeText}>Sold out</Text></View>
    )}
    {!group.isSoldOut && group.hasFewSeats && (
      <View style={styles.fewSeatsBadge}><Text style={styles.badgeText}>Λίγα εισιτήρια</Text></View>
    )}
  </View>
);

// ─── Offer row with stepper ───────────────────────────────────────────────────

type OfferRowProps = {
  offer: SectionOffer;
  qty: number;
  atMax: boolean;
  currencySymbol: string;
  onDecrement: () => void;
  onIncrement: () => void;
};
const ZoneOfferRow: React.FC<OfferRowProps> = ({ offer, qty, atMax, currencySymbol, onDecrement, onIncrement }) => {
  const isSoldOut = offer.discount.isSoldOut;
  return (
    <View style={[styles.offerRow, isSoldOut && styles.offerRowDisabled]}>
      <View style={styles.offerInfo}>
        <Text style={[styles.offerName, isSoldOut && styles.textMuted]}>{offer.zoneSection.name}</Text>
        <Text style={[styles.offerPrice, isSoldOut && styles.textMuted]}>
          {offer.price > 0 ? `${offer.price.toFixed(0)}${currencySymbol}` : 'Δωρεάν'}
        </Text>
      </View>
      {!isSoldOut && (
        <View style={styles.stepper}>
          <TouchableOpacity style={[styles.stepBtn, qty === 0 && styles.stepBtnDisabled]} onPress={onDecrement} disabled={qty === 0}>
            <Text style={[styles.stepText, qty === 0 && styles.stepTextDisabled]}>−</Text>
          </TouchableOpacity>
          <Text style={styles.qtyValue}>{qty}</Text>
          <TouchableOpacity style={[styles.stepBtn, atMax && styles.stepBtnDisabled]} onPress={onIncrement} disabled={atMax}>
            <Text style={[styles.stepText, atMax && styles.stepTextDisabled]}>+</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

const NonNumberedVenue: React.FC<Props> = ({
  offers, quantities, setQuantities, maxQuantity, availability, onSubmit, reserving,
}) => {
  const insets = useSafeAreaInsets();
  const groups = useMemo(() => groupByZone(offers), [offers]);
  const totalQty = useMemo(() => Object.values(quantities).reduce((s, v) => s + v, 0), [quantities]);
  const totalPrice = useMemo(
    () => offers.reduce((sum, o) => sum + (quantities[o.key] ?? 0) * o.price, 0),
    [offers, quantities],
  );
  const currencySymbol = availability.currencySymbol ?? '€';

  const renderGroup = ({ item: group }: { item: ZoneGroup }) => (
    <View style={styles.zoneCard}>
      <ZoneHeader group={group} />
      {group.offers.map((offer) => (
        <ZoneOfferRow
          key={offer.key}
          offer={offer}
          qty={quantities[offer.key] ?? 0}
          atMax={totalQty >= maxQuantity}
          currencySymbol={currencySymbol}
          onDecrement={() =>
            setQuantities((prev) => ({ ...prev, [offer.key]: Math.max(0, (prev[offer.key] ?? 0) - 1) }))
          }
          onIncrement={() =>
            setQuantities((prev) => ({ ...prev, [offer.key]: (prev[offer.key] ?? 0) + 1 }))
          }
        />
      ))}
    </View>
  );

  return (
    <View style={styles.root}>
      <FlatList
        data={groups}
        keyExtractor={(g) => String(g.zoneId)}
        renderItem={renderGroup}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: insets.bottom + 90 }}
        showsVerticalScrollIndicator={false}
      />
      <CartBottomSheet
        totalQty={totalQty}
        totalPrice={totalPrice}
        currencySymbol={currencySymbol}
        onSubmit={onSubmit}
        reserving={reserving}
        disabled={reserving || totalQty === 0}
        insetBottom={insets.bottom}
      />
    </View>
  );
};

const PURPLE = Theme.colors.purple[500];
const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_MUTED = Theme.colors.grey[600];
const BORDER = Theme.colors.grey[700];

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.white },
  zoneCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 12,
    overflow: 'hidden',
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderLeftWidth: 4,
    backgroundColor: Theme.colors.grey[100] ?? Theme.colors.grey[200],
    gap: 8,
  },
  zoneName: { flex: 1, fontSize: 15, fontFamily: Theme.fonts.fontFamily.semibold, color: TEXT_PRIMARY },
  soldOutBadge: { backgroundColor: Theme.colors.red[500], borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 },
  fewSeatsBadge: { backgroundColor: Theme.colors.orange[500], borderRadius: 4, paddingHorizontal: 6, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontFamily: '700', color: '#fff' },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
  },
  offerRowDisabled: { opacity: 0.45 },
  offerInfo: { flex: 1 },
  offerName: { fontSize: 14, color: TEXT_PRIMARY },
  offerPrice: { fontSize: 13, fontFamily: Theme.fonts.fontFamily.semibold, color: TEXT_PRIMARY, marginTop: 2 },
  textMuted: { color: TEXT_MUTED },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 1, borderColor: PURPLE,
    alignItems: 'center', justifyContent: 'center',
  },
  stepBtnDisabled: { borderColor: '#DCDDE1' },
  stepText: { fontSize: 16, color: PURPLE, lineHeight: 20 },
  stepTextDisabled: { color: TEXT_MUTED },
  qtyValue: { fontSize: 15, fontFamily: '700', color: TEXT_PRIMARY, minWidth: 20, textAlign: 'center' },
});

export default NonNumberedVenue;
