import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, StyleSheet, Animated, Easing } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';

import { hasFewSeatsLeft } from '../helpers/lowAvailability';

import CartBottomSheet from './CartBottomSheet';
import NonNumberedCartSheet from './NonNumberedCartSheet';
import Spacer from '@components/Spacer';
import Stepper from '@components/Stepper';
import Divider from '@components/Divider';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import type { EventAvailability, SectionOffer } from '../../../types/ticketing';

type Props = {
  offers: SectionOffer[];
  quantities: Record<string, number>;
  setQuantities: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  maxQuantity: number;
  availability: EventAvailability;
  onSubmit: () => void;
  reserving: boolean;
  floorplanImageUrl?: string | null;
};

type ZoneGroup = {
  zoneId: number;
  zoneName: string;
  colorHex: string;
  isSoldOut: boolean;
  hasFewSeats: boolean;
  offers: SectionOffer[];
};

/** Discount rows of one zone share its section's seats: key for that shared pool. */
const seatPoolKey = (offer: SectionOffer) => `${offer.zone.id}-${offer.zoneSection.seatTypeId}`;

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
  }
  for (const group of map.values()) {
    // Mark zone as sold out only if every offer is sold out
    group.isSoldOut = group.offers.every((o) => o.discount.isSoldOut);
    // Seats left in the zone: its discount rows share a section's seats, so count each pool once
    const seatsByPool = new Map(group.offers.map((o) => [seatPoolKey(o), o.zoneSection.availableSeats]));
    const seatsLeft = [...seatsByPool.values()].reduce((sum, n) => sum + Math.max(0, n), 0);
    group.hasFewSeats = !group.isSoldOut && hasFewSeatsLeft(seatsLeft);
  }
  return [...map.values()];
}

const SoldOutBadge = () => {
  const t = useT();
  return (
    <View style={styles.soldOutBadge}>
      <Text style={styles.badgeText}>{t('Sold out')}</Text>
    </View>
  );
};

const FewSeatsBadge = () => {
  const t = useT();
  return (
    <View style={styles.fewSeatsBadge}>
      <Text style={styles.badgeText}>{t('Few tickets left')}</Text>
    </View>
  );
};

// ─── Zone header ─────────────────────────────────────────────────────────────

type ZoneHeaderProps = { group: ZoneGroup };
const ZoneHeader: React.FC<ZoneHeaderProps> = ({ group }) => (
  <View style={styles.zoneHeader}>
    <View
      style={[styles.indicator, { backgroundColor: group.isSoldOut ? Theme.colors.darkBlue[50] : group.colorHex }]}
    />
    <Spacer spacing={12} horizontal />
    <Text style={[styles.zoneName, group.isSoldOut && styles.offerRowDisabled]}>{group.zoneName}</Text>
    {group.isSoldOut ? <SoldOutBadge /> : null}
    {!group.isSoldOut && group.hasFewSeats ? <FewSeatsBadge /> : null}
  </View>
);

// ─── Offer row with stepper ───────────────────────────────────────────────────

type OfferRowProps = {
  offer: SectionOffer;
  qty: number;
  /** Highest quantity this row may reach (order, discount and seats-left caps). */
  max: number;
  isLast: boolean;
  currencySymbol: string;
  onDecrement: () => void;
  onIncrement: () => void;
};
const ZoneOfferRow: React.FC<OfferRowProps> = ({
  offer,
  qty,
  max,
  isLast,
  currencySymbol,
  onDecrement,
  onIncrement,
}) => {
  // const isSoldOut = true;
  const isSoldOut = offer.discount.isSoldOut;
  return (
    // The next row's paddingTop is the space below the divider
    <View style={styles.offerRowContainer}>
      <View style={styles.offerRow}>
        <View style={[styles.offerInfo, isSoldOut && styles.offerRowDisabled]}>
          <Text style={styles.offerName}>
            {offer?.section?.name} -
            <Text style={styles.discountName}> {offer.discount.name || offer.zoneSection.name}</Text>
          </Text>
          <Text style={styles.offerPrice}>{offer.price > 0 ? `${offer.price}${currencySymbol}` : 'Δωρεάν'}</Text>
        </View>
        {!isSoldOut ? (
          <Stepper
            value={qty}
            min={0}
            max={max}
            onDecrement={onDecrement}
            onIncrement={onIncrement}
          />
        ) : (
          <SoldOutBadge />
        )}
      </View>
      {!isLast ? (
        <>
          <Spacer spacing={16} />
          <Divider color={Theme.colors.grey[600]} />
        </>
      ) : null}
    </View>
  );
};

// ─── Main component ───────────────────────────────────────────────────────────

const NonNumberedVenue: React.FC<Props> = ({
  offers,
  quantities,
  setQuantities,
  maxQuantity,
  availability,
  onSubmit,
  reserving,
  floorplanImageUrl,
}) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [mapOpen, setMapOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [floorplanAspectRatio, setFloorplanAspectRatio] = useState(16 / 9);
  const groups = useMemo(() => groupByZone(offers), [offers]);
  const totalQty = useMemo(() => Object.values(quantities).reduce((s, v) => s + v, 0), [quantities]);
  // Tickets picked per seat pool: all discount rows of a zone draw from the same seats
  const usedByPool = useMemo(() => {
    const used: Record<string, number> = {};
    for (const o of offers) used[seatPoolKey(o)] = (used[seatPoolKey(o)] ?? 0) + (quantities[o.key] ?? 0);
    return used;
  }, [offers, quantities]);

  /**
   * Like Ticketing.Web's _getEffectiveMaxForZone: the smallest of what's left of the
   * order, the seats left in the zone (shared by its discounts) and the discount's own
   * cap (0 = none). availableSeats 0 means "not reported"; sold out comes from the flag.
   */
  const rowMax = (offer: SectionOffer, qty: number) => {
    const orderLeft = maxQuantity - totalQty;
    const { availableSeats } = offer.zoneSection;
    const seatsLeft = availableSeats > 0 ? availableSeats - (usedByPool[seatPoolKey(offer)] ?? 0) : Infinity;
    const discountCap = offer.discount.maxQuantity > 0 ? offer.discount.maxQuantity : Infinity;
    return Math.min(discountCap, qty + Math.max(0, Math.min(orderLeft, seatsLeft)));
  };
  const totalPrice = useMemo(
    () => offers.reduce((sum, o) => sum + (quantities[o.key] ?? 0) * o.price, 0),
    [offers, quantities],
  );
  const currencySymbol = availability.currencySymbol ?? '€';
  // Distance from the bar's top edge to the root's bottom edge (bar height + root
  // paddingBottom), measured so the cart sheet sits exactly on the bar on every device.
  const [rootH, setRootH] = useState<number | undefined>(undefined);
  const [barY, setBarY] = useState<number | undefined>(undefined);
  const cartSheetH = rootH != null && barY != null ? rootH - barY : 78 + insets.bottom;

  const toggleMap = () => {
    setMapOpen(!mapOpen);
  };

  const headerBottomRadius = mapOpen ? 0 : 8;

  const renderGroup = ({ item: group }: { item: ZoneGroup }) => (
    <View style={styles.zoneCard}>
      <ZoneHeader group={group} />
      <Divider color={BORDER} />
      {group.offers.map((offer, index) => (
        <ZoneOfferRow
          key={offer.key}
          offer={offer}
          qty={quantities[offer.key] ?? 0}
          max={rowMax(offer, quantities[offer.key] ?? 0)}
          isLast={index === group.offers.length - 1}
          currencySymbol={currencySymbol}
          onDecrement={() =>
            setQuantities((prev) => ({ ...prev, [offer.key]: Math.max(0, (prev[offer.key] ?? 0) - 1) }))
          }
          onIncrement={() => setQuantities((prev) => ({ ...prev, [offer.key]: (prev[offer.key] ?? 0) + 1 }))}
        />
      ))}
    </View>
  );

  return (
    <View style={styles.root} onLayout={(e) => setRootH(e.nativeEvent.layout.height)}>
      <Text style={styles.header}>{t('Choose tickets')}</Text>
      <Spacer spacing={16} />
      {floorplanImageUrl ? (
        <View style={styles.mapContainer}>
          <View
            style={[
              styles.imageHeader,
              { borderBottomLeftRadius: headerBottomRadius, borderBottomRightRadius: headerBottomRadius },
            ]}
          >
            <Text style={styles.mapHeader}>{t('Map')}</Text>
            <IconButton name={mapOpen ? 'eyeOff' : 'eyeOn'} size={24} onPress={toggleMap} />
          </View>
          {mapOpen ? (
            <View style={styles.floorplanImageWrapper}>
              <FastImage
                source={{ uri: floorplanImageUrl }}
                style={[styles.floorplanImage, { aspectRatio: floorplanAspectRatio }]}
                resizeMode="contain"
                onLoad={(e) => {
                  const { width, height } = e.nativeEvent;
                  if (width > 0 && height > 0) setFloorplanAspectRatio(width / height);
                }}
              />
            </View>
          ) : null}
          <Spacer spacing={16} />
        </View>
      ) : null}
      <FlatList
        data={groups}
        keyExtractor={(g) => String(g.zoneId)}
        renderItem={renderGroup}
        contentContainerStyle={styles.scrollView}
        showsVerticalScrollIndicator={false}
      />
      <View onLayout={(e) => setBarY(e.nativeEvent.layout.y)}>
        <CartBottomSheet
          totalQty={totalQty}
          totalPrice={totalPrice}
          currencySymbol={currencySymbol}
          onSubmit={onSubmit}
          reserving={reserving}
          disabled={reserving || totalQty === 0}
          insetBottom={insets.bottom}
          onPress={totalQty > 0 ? () => setIsCartOpen(true) : undefined}
        />
      </View>
      <NonNumberedCartSheet
        visible={isCartOpen}
        cartSheetH={cartSheetH}
        offers={offers}
        quantities={quantities}
        maxQuantity={maxQuantity}
        currencySymbol={currencySymbol}
        onClose={() => setIsCartOpen(false)}
        onQuantityChange={(key, qty) => setQuantities((prev) => ({ ...prev, [key]: qty }))}
        onDeleteAll={() => {
          setQuantities({});
          setIsCartOpen(false);
        }}
      />
    </View>
  );
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const BORDER = Theme.colors.grey[700];

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.white, paddingVertical: 16 },
  header: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
    paddingHorizontal: 16,
  },
  scrollView: {
    paddingHorizontal: 16,
  },
  mapContainer: {
    marginHorizontal: 20,
  },
  imageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderColor: BORDER,
    borderWidth: 1,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  floorplanImageWrapper: {
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    overflow: 'hidden',
    borderColor: BORDER,
    borderTopWidth: 0,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderLeftWidth: 1,
  },
  floorplanImage: {
    width: '100%',
  },
  indicator: { height: 28, width: 6, borderRadius: 3 },
  zoneCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: BORDER,
    marginBottom: 12,
    overflow: 'hidden',
    padding: 16,
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 16,
  },
  zoneName: {
    flex: 1,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  soldOutBadge: { backgroundColor: Theme.colors.red[500], borderRadius: 4, padding: 4 },
  fewSeatsBadge: {
    backgroundColor: Theme.colors.orange[500],
    borderRadius: 4,
    padding: 4,
  },
  badgeText: {
    fontSize: Theme.fonts.fontSize.overline,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.white,
  },
  mapHeader: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  offerRowContainer: {
    paddingTop: 16,
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  offerRowDisabled: { opacity: 0.4 },
  offerInfo: { flex: 1 },
  offerName: {
    fontSize: Theme.fonts.fontSize.body2,
    color: TEXT_PRIMARY,
    fontFamily: Theme.fonts.fontFamily.normal,
  },
  discountName: {
    fontSize: Theme.fonts.fontSize.body2,
    color: TEXT_PRIMARY,
    fontFamily: Theme.fonts.fontFamily.italic,
    fontStyle: 'italic',
  },
  offerPrice: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
    marginTop: 2,
  },
});

export default NonNumberedVenue;
