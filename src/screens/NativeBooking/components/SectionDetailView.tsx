import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import Stepper from '@components/Stepper';
import type { SectionOffer } from '../../../types/ticketing';
import type { OverviewSeat } from '../../../utils/tellerParser';
import Divider from '@components/Divider';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';

type Props = {
  offer: SectionOffer;
  quantity: number;
  maxQty: number;
  cartSheetH: number;
  reserving: boolean;
  /** Selected seats belonging to this zone */
  selectedZoneSeats: OverviewSeat[];
  collapsed: boolean;
  onExpand: () => void;
  onQuantityChange: (q: number) => void;
  onSelectSeats: () => void;
  /** Called when the user wants to go back to the stepper */
  onClearZoneSeats: () => void;
  onLayout: (h: number) => void;
};

const SectionDetailView: React.FC<Props> = ({
  offer,
  quantity,
  maxQty,
  cartSheetH,
  reserving,
  selectedZoneSeats,
  collapsed,
  onExpand,
  onQuantityChange,
  onSelectSeats,
  onLayout,
}) => {
  const t = useT();
  const [showStepper, setShowStepper] = useState(false);
  const hasSelection = selectedZoneSeats.length > 0 && !showStepper;

  const selectedSeats = useMemo(() => {
    const byRow = new Map<string, string[]>();
    for (const s of selectedZoneSeats) {
      if (!byRow.has(s.rowLabel)) byRow.set(s.rowLabel, []);
      byRow.get(s.rowLabel)!.push(s.seatLabel);
    }
    return [...byRow.entries()].map(([row, seats]) => `${row}/${seats.join('-')}`).join(', ');
  }, [selectedZoneSeats]);

  if (collapsed) {
    return (
      <TouchableOpacity
        style={[styles.detailContainer, { paddingBottom: cartSheetH + 16 }]}
        onLayout={(e) => onLayout(e.nativeEvent.layout.height + 20)}
        onPress={onExpand}
        activeOpacity={0.7}
      >
        <View style={styles.detailHeader}>
          <View style={[styles.detailZoneBar, { backgroundColor: offer.zone.colorHex }]} />
          <Text style={styles.detailZoneName}>{offer.zone.name}</Text>
          <Text style={styles.detailZonePrice}>{offer.zone.priceRange}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={[styles.detailContainer, { paddingBottom: cartSheetH + 16 }]}
      onLayout={(e) => onLayout(e.nativeEvent.layout.height + 20)}
    >
      <View style={styles.detailHeader}>
        <View style={[styles.detailZoneBar, { backgroundColor: offer.zone.colorHex }]} />
        <Text style={styles.detailZoneName}>{offer.zone.name}</Text>
        <Text style={styles.detailZonePrice}>{offer.zone.priceRange}</Text>
      </View>
      <Spacer spacing={16} />
      <Divider color={Theme.colors.grey[600]} />

      {hasSelection ? (
        /* ── Summary view ── */
        <View style={styles.summaryRow}>
          <View style={styles.summaryInfo}>
            <Text style={styles.summaryLabel}>{t('Selected seats')}</Text>
            <Text style={styles.summarySeats}>{selectedSeats}</Text>
          </View>
          <TouchableOpacity onPress={() => setShowStepper(true)} disabled={reserving} activeOpacity={0.7}>
            <Text style={styles.addSeatsBtnText}>{t('Select seats')}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* ── Stepper view ── */
        <>
          <View style={styles.stepperRow}>
            <Text style={styles.stepperLabel}>{t('How many seats?')}</Text>
            <Stepper
              value={quantity}
              min={1}
              max={maxQty}
              onDecrement={() => onQuantityChange(Math.max(1, quantity - 1))}
              onIncrement={() => onQuantityChange(Math.min(maxQty, quantity + 1))}
            />
          </View>
          <SecondaryButton
            onPress={() => {
              onSelectSeats();
              setShowStepper(false);
            }}
            isDisabled={reserving}
            label={t('Select seats')}
            outline
          />
        </>
      )}
    </View>
  );
};

const PURPLE = Theme.colors.purple[500];
const TEXT_PRIMARY = Theme.colors.darkBlue[900];

const styles = StyleSheet.create({
  detailContainer: { paddingHorizontal: 16 },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailZoneBar: { width: 4, height: 28, borderRadius: 2 },
  detailZoneName: {
    flex: 1,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  detailZonePrice: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },

  // ── Summary ──────────────────────────────────────────────────────────────────
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 16,
  },
  summaryInfo: { flex: 1 },
  summaryLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: TEXT_PRIMARY,
  },
  summarySeats: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_PRIMARY,
    marginTop: 2,
  },
  addSeatsBtnText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: PURPLE,
  },

  // ── Stepper row ───────────────────────────────────────────────────────────────
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  stepperLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_PRIMARY,
  },
});

export default SectionDetailView;
