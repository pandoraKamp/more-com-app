import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import { useSectionPickerStore } from '@store';
import { cartSeatIdsForOffer } from '../helpers/floorplanHelper';

import BottomSheet, { type BottomSheetRef } from '@components/BottomSheet';
import Stepper from '@components/Stepper';
import Spacer from '@components/Spacer';
import PrimaryButton from '@components/buttons/PrimaryButton';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';
import type { NonNumberedPick } from '../helpers/useOfferActions';

type Props = {
  offer: SectionOffer | null;
  maxQuantity: number;
  currencySymbol: string;
  reserving: boolean;
  onConfirm: (offer: SectionOffer, picks: NonNumberedPick[]) => void;
  onDismiss: () => void;
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];

/**
 * One stepper row per discount of the tapped section only. A zone can span many
 * sections (e.g. one per time slot), and tickets are reserved under this offer's
 * seat type, so other sections' discounts don't belong here.
 */
const rowsFor = (offer: SectionOffer) =>
  offer.zoneSection.discounts.map((discount) => ({
    key: `${offer.zoneSection.seatTypeId}-${discount.discountId}`,
    discount,
  }));

/** What the cart already holds for this section and zone, per row: the sheet's starting point. */
const quantitiesInCart = (offer: SectionOffer): Record<string, number> => {
  const { cartSeatIds, cartEntries, cartDiscountOverrides } = useSectionPickerStore.getState();
  const rows = rowsFor(offer);
  const result: Record<string, number> = {};
  for (const seatId of cartSeatIdsForOffer(offer, cartSeatIds, cartEntries)) {
    const discount = cartDiscountOverrides[seatId] ?? cartEntries[seatId].offer.discount;
    const row = rows.find((r) => r.discount.id === discount.id);
    if (row) result[row.key] = (result[row.key] ?? 0) + 1;
  }
  return result;
};

const NonNumberedSheet: React.FC<Props> = ({ offer, maxQuantity, reserving, currencySymbol, onConfirm, onDismiss }) => {
  const t = useT();
  const sheetRef = useRef<BottomSheetRef>(null);
  // Quantity per discount row, keyed by rowKey
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  // Tickets of this section already in the cart: the sheet then edits them
  const [inCart, setInCart] = useState(false);

  useEffect(() => {
    if (offer) {
      const initial = quantitiesInCart(offer);
      setQuantities(initial);
      setInCart(Object.keys(initial).length > 0);
      sheetRef.current?.show();
    } else {
      sheetRef.current?.hide();
    }
  }, [offer]);

  if (!offer) return null;

  const rows = rowsFor(offer);
  const qtyOf = (key: string) => quantities[key] ?? 0;
  const totalQuantity = rows.reduce((sum, r) => sum + qtyOf(r.key), 0);
  const totalPrice = rows.reduce((sum, r) => sum + qtyOf(r.key) * r.discount.price, 0);

  // maxQuantity caps the tickets across all discounts, not each one
  const changeQty = (key: string, delta: number) =>
    setQuantities((prev) => ({ ...prev, [key]: Math.max(0, (prev[key] ?? 0) + delta) }));

  const handleConfirm = () => {
    const picks: NonNumberedPick[] = rows
      .filter((r) => qtyOf(r.key) > 0)
      .map((r) => ({ discount: r.discount, quantity: qtyOf(r.key) }));
    onConfirm(offer, picks);
  };

  return (
    <BottomSheet ref={sheetRef} title={t('Choose tickets')} onClose={onDismiss}>
      <Spacer spacing={16} />
      <View style={styles.row}>
        <View style={[styles.colorBar, { backgroundColor: offer.zone.colorHex }]} />
        <Spacer spacing={10} horizontal />
        <Text style={styles.zoneNameTitle}>
          {offer.zoneSection.name && offer.zoneSection.name !== offer.zone.name
            ? `${offer.zone.name} · ${offer.zoneSection.name}`
            : offer.zone.name}
        </Text>
      </View>
      <Spacer spacing={16} />
      <Divider />
      {rows.map(({ key, discount }) => (
        <React.Fragment key={key}>
          <View style={styles.stepperRow}>
            <Text style={styles.zoneName}>
              {offer.zone.name} - <Text style={styles.discountName}>{discount.name}</Text>
            </Text>
            <Stepper
              value={qtyOf(key)}
              min={0}
              max={qtyOf(key) + Math.max(0, maxQuantity - totalQuantity)}
              onDecrement={() => changeQty(key, -1)}
              onIncrement={() => changeQty(key, 1)}
            />
          </View>
          <Divider />
        </React.Fragment>
      ))}
      <Spacer spacing={20} />
      <PrimaryButton
        primaryLabel={`${inCart ? t('Update cart') : t('Add to cart')} · ${totalPrice.toFixed(2)}${currencySymbol}`}
        onPress={handleConfirm}
        isDisabled={totalQuantity === 0 && !inCart}
        isLoading={reserving}
      />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorBar: {
    width: 6,
    height: 28,
    borderRadius: 3,
  },
  zoneNameTitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  zoneName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_PRIMARY,
    flex: 1,
  },
  discountName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.italic,
    color: TEXT_PRIMARY,
    fontStyle: 'italic',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
});

export default NonNumberedSheet;
