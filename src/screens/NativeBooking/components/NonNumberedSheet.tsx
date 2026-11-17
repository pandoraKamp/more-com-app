import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import BottomSheet, { type BottomSheetRef } from '@components/BottomSheet';
import Stepper from '@components/Stepper';
import Spacer from '@components/Spacer';
import PrimaryButton from '@components/buttons/PrimaryButton';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';

type Props = {
  offer: SectionOffer | null;
  maxQuantity: number;
  currencySymbol: string;
  reserving: boolean;
  onConfirm: (offer: SectionOffer, quantity: number) => void;
  onDismiss: () => void;
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];

const NonNumberedSheet: React.FC<Props> = ({ offer, maxQuantity, reserving, currencySymbol, onConfirm, onDismiss }) => {
  const t = useT();
  const sheetRef = useRef<BottomSheetRef>(null);
  const [quantity, setQuantity] = useState(0);
  const [totalPrice, setTotalPrice] = useState(0);

  useEffect(() => {
    if (offer) {
      setQuantity(0);
      setTotalPrice(0);
      sheetRef.current?.show();
    } else {
      sheetRef.current?.hide();
    }
  }, [offer]);

  if (!offer) return null;

  const handleIncrement = (price: number) => {
    setQuantity((q) => Math.min(maxQuantity, q + 1));
    setTotalPrice(totalPrice + price);
  };
  const handleDecrement = (price: number) => {
    setQuantity((q) => Math.max(0, q - 1));
    setTotalPrice(totalPrice - price);
  };

  return (
    <BottomSheet ref={sheetRef} title={t('Choose tickets')} onClose={onDismiss}>
      <Spacer spacing={16} />
      <View style={styles.row}>
        <View style={[styles.colorBar, { backgroundColor: offer.zone.colorHex }]} />
        <Spacer spacing={10} horizontal />
        <Text style={styles.zoneNameTitle}>{offer.zone.name}</Text>
      </View>
      <Spacer spacing={16} />
      <Divider />
      {offer.zone.sections.map((section) =>
        section.discounts.map((discount) => (
          <React.Fragment key={`${section.seatTypeId}-${discount.discountId}`}>
            <View style={styles.stepperRow}>
              <Text style={styles.zoneName}>
                {offer.zone.name} - <Text style={styles.discountName}>{discount.name}</Text>
              </Text>
              <Stepper
                value={quantity}
                min={0}
                max={maxQuantity}
                onDecrement={() => handleDecrement(discount.price)}
                onIncrement={() => handleIncrement(discount.price)}
              />
            </View>
            <Divider />
          </React.Fragment>
        )),
      )}
      <Spacer spacing={20} />
      <PrimaryButton
        primaryLabel={`${t('Add to cart')} · ${totalPrice.toFixed(2)}${currencySymbol}`}
        onPress={() => onConfirm(offer, quantity)}
        isDisabled={quantity === 0}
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
