import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import BottomSheet, { type BottomSheetRef } from '@components/BottomSheet';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';

export type PricezoneSheetRef = {
  show: () => void;
  hide: () => void;
};

type Props = {
  offers: SectionOffer[];
  selectedOffer: SectionOffer;
  onSelect: (offer: SectionOffer) => void;
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];

const PricezoneSheet = forwardRef<PricezoneSheetRef, Props>(({ offers, selectedOffer, onSelect }, ref) => {
  const t = useT();
  const sheetRef = useRef<BottomSheetRef>(null);

  useImperativeHandle(ref, () => ({
    show: () => sheetRef.current?.show(),
    hide: () => sheetRef.current?.hide(),
  }));

  return (
    <BottomSheet ref={sheetRef} title={t('Section')}>
      <Spacer spacing={16} />
      <View>
        {offers.map((offer) => {
          const isSelected = offer.zone.id === selectedOffer.zone.id;
          return (
            <TouchableOpacity
              key={offer.key}
              style={[styles.row, isSelected && styles.rowSelected]}
              onPress={() => onSelect(offer)}
              activeOpacity={0.7}
            >
              <View style={[styles.colorBar, { backgroundColor: offer.zone.colorHex }]} />
              <Spacer spacing={10} horizontal />
              <View style={styles.info}>
                <Text style={styles.zoneName}>{offer.zone.name}</Text>
              </View>
              <Text style={styles.priceRange}>{offer.zone.priceRange}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </BottomSheet>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    marginBottom: 8
  },
  rowSelected: {
    backgroundColor: Theme.colors.purple[50],
    borderColor: Theme.colors.purple[500],
  },
  colorBar: {
    width: 6,
    height: 20,
    borderRadius: 3,
  },
  info: { flex: 1 },
  zoneName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  priceRange: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  checkDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Theme.colors.purple[500],
  },
});

export default PricezoneSheet;
