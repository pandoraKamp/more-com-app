import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, type LayoutChangeEvent } from 'react-native';
import { useT } from '@transifex/react';

import Stepper from '@components/Stepper';
import Divider from '@components/Divider';
import SecondaryButton from '@components/buttons/SecondaryButton';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import PricezoneSheet, { type PricezoneSheetRef } from './PricezoneSheet';

import { Theme } from '@theme';
import { useBooking, useEventData } from '../helpers/SectionPickerContext';
import { useDelayedFlag } from '../helpers/useDelayedFlag';

// Covers SnapDrawer.animateTo (150ms): the compact rendering swaps in after it.
const COLLAPSE_SWAP_MS = 170;
// Size of the dot flown from the "Select seats" button (px per seat-SVG unit).
// There's no seat grid to size it from, so it's close to a typical on-screen seat.
const SELECT_SEATS_DOT_UNIT = 1.5;

/** The selected section in the drawer: zone, pricezone switcher, quantity and "Select seats". */
const SectionDetailView: React.FC = () => {
  const t = useT();
  const { reserving, floorplanOffers, hasTwoLevelFloorplan } = useEventData();
  const {
    selectedOffer: offer,
    quantity,
    setQuantity,
    maxQty,
    maxQuantity,
    isAtMaxQuantity,
    cartSheetH,
    selectedZoneSeats,
    isDetailCollapsed,
    handleExpandDetail,
    pickSeatsToAdd,
    addSeats,
    handleSelectOffer,
    handleCollapsedDetailLayout,
    setDetailNaturalH,
    flyToBag,
    hasOrphanSeats,
  } = useBooking();

  const [showStepper, setShowStepper] = useState(false);
  const hasSelection = selectedZoneSeats.length > 0 && !showStepper;
  const pricezoneSheetRef = useRef<PricezoneSheetRef>(null);
  const selectSeatsBtnRef = useRef<View>(null);

  // On collapse the full body stays while the drawer shrinks over it, and only
  // swaps to the compact rendering once that animation is done. Expanding is immediate.
  const collapsed = useDelayedFlag(isDetailCollapsed, { onDelayMs: COLLAPSE_SWAP_MS });

  // The drawer's resting height follows this view's height.
  const handleLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height + 20;
    if (collapsed) handleCollapsedDetailLayout(h);
    // Mid-collapse the still-expanded body may re-layout (e.g. stepper -> "Selected
    // seats" summary). Ignore it, or the drawer would grow back.
    else if (!isDetailCollapsed) setDetailNaturalH(h);
  };

  // Auto-selects seats; if any are added, one dot in the section's colour flies
  // from the button to the bag. Measured before switching to the summary view,
  // which unmounts the button.
  // The flight is launched first and the selection applied a frame later: its
  // re-render takes a few dozen ms of JS, and would otherwise hold back the
  // flight's hand-off to the UI thread by that long.
  const handleSelectSeatsPress = () => {
    const select = (origin: { x: number; y: number } | null) => {
      const seatIds = pickSeatsToAdd();
      if (seatIds.length > 0 && origin && offer) {
        flyToBag.launchFlight({ ...origin, unit: SELECT_SEATS_DOT_UNIT, color: offer.zone.colorHex });
      }
      requestAnimationFrame(() => {
        addSeats(seatIds);
        setShowStepper(false);
      });
    };
    const btn = selectSeatsBtnRef.current;
    if (!btn) {
      select(null);
      return;
    }
    btn.measureInWindow((x, y, w, h) => select(w > 0 ? { x: x + w / 2, y: y + h / 2 } : null));
  };

  // Every pricezone of this section, for the switcher.
  const sectionCode = offer?.section.sectionCode;
  const allOffersForSection = useMemo(
    () => floorplanOffers.filter((o) => o.section.sectionCode === sectionCode),
    [floorplanOffers, sectionCode],
  );
  const hasMultipleZones = allOffersForSection.length > 1;

  const selectedSeats = useMemo(() => {
    const byRow = new Map<string, string[]>();
    for (const s of selectedZoneSeats) {
      if (!byRow.has(s.rowLabel)) byRow.set(s.rowLabel, []);
      byRow.get(s.rowLabel)!.push(s.seatLabel);
    }
    return [...byRow.entries()].map(([row, seats]) => `${row}/${seats.join('-')}`).join(', ');
  }, [selectedZoneSeats]);

  if (!offer) return null;

  if (collapsed) {
    return (
      <TouchableOpacity
        style={[styles.detailContainer, { paddingBottom: cartSheetH + 16 }]}
        onLayout={handleLayout}
        onPress={handleExpandDetail}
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
    <>
      <View style={[styles.detailContainer, { paddingBottom: cartSheetH + 16 }]} onLayout={handleLayout}>
        {hasTwoLevelFloorplan && hasMultipleZones ? (
          <TouchableOpacity
            style={[styles.pricezoneRow, hasOrphanSeats && styles.pricezoneRowDisabled]}
            onPress={() => pricezoneSheetRef.current?.show()}
            activeOpacity={0.7}
            // Like the Map pill: no switching zones while the selection leaves a seat empty
            disabled={hasOrphanSeats}
            accessibilityState={{ disabled: hasOrphanSeats }}
          >
            <View style={[styles.row, { flex: 1 }]}>
              <View style={[styles.detailZoneBar, { backgroundColor: offer.zone.colorHex }]} />
              <Spacer spacing={10} horizontal />
              <Text style={[styles.detailZoneName, hasOrphanSeats && styles.textDisabled]}>{offer.zone.name}</Text>
              <Spacer spacing={10} horizontal />
              <Text style={[styles.detailZonePrice, hasOrphanSeats && styles.textDisabled]}>
                {offer.zone.priceRange}
              </Text>
            </View>
            <MoreIcons name="chevron-down" size={24} color={hasOrphanSeats ? TEXT_DISABLED : TEXT_PRIMARY} />
          </TouchableOpacity>
        ) : (
          <View style={styles.detailHeader}>
            <View style={[styles.detailZoneBar, { backgroundColor: offer.zone.colorHex }]} />
            <Text style={styles.detailZoneName}>{offer.zone.name}</Text>
            <Text style={styles.detailZonePrice}>{offer.zone.priceRange}</Text>
          </View>
        )}

        <Spacer spacing={16} />
        <Divider color={Theme.colors.grey[600]} />

        {hasSelection ? (
          /* ── Summary view ── */
          <View style={styles.summaryRow}>
            <View style={styles.summaryInfo}>
              <Text style={styles.summaryLabel}>{t('Selected seats')}</Text>
              <Text style={styles.summarySeats}>{selectedSeats}</Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowStepper(true)}
              disabled={reserving || isAtMaxQuantity}
              activeOpacity={0.7}
            >
              <Text style={[styles.addSeatsBtnText, isAtMaxQuantity && styles.addSeatsBtnTextDisabled]}>
                {t('Select seats')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* ── Stepper view ── */
          <>
            {isAtMaxQuantity ? (
              <Text style={styles.maxReachedText}>
                {t('You have reached the maximum of {count} tickets per order', { count: maxQuantity })}
              </Text>
            ) : (
              <View style={styles.stepperRow}>
                <Text style={styles.stepperLabel}>{t('How many seats?')}</Text>
                <Stepper
                  value={quantity}
                  min={1}
                  max={maxQty}
                  onDecrement={() => setQuantity(Math.max(1, quantity - 1))}
                  onIncrement={() => setQuantity(Math.min(maxQty, quantity + 1))}
                />
              </View>
            )}
            <View ref={selectSeatsBtnRef} collapsable={false}>
              <SecondaryButton
                onPress={handleSelectSeatsPress}
                isDisabled={reserving || isAtMaxQuantity}
                label={t('Select seats')}
                outline
              />
            </View>
          </>
        )}
      </View>

      {hasMultipleZones ? (
        <PricezoneSheet
          ref={pricezoneSheetRef}
          offers={allOffersForSection}
          selectedOffer={offer}
          onSelect={(o) => {
            handleSelectOffer(o);
            pricezoneSheetRef.current?.hide();
          }}
        />
      ) : null}
    </>
  );
};

const PURPLE = Theme.colors.purple[500];
const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_DISABLED = Theme.colors.grey[600];

const styles = StyleSheet.create({
  detailContainer: { paddingHorizontal: 16 },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailZoneBar: { width: 6, height: 28, borderRadius: 2 },
  detailZoneName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  detailZonePrice: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Same greyed-out look as the disabled Map pill (SectionsBackPill)
  pricezoneRowDisabled: {
    backgroundColor: Theme.colors.grey[300],
    borderColor: Theme.colors.grey[300],
  },
  textDisabled: { color: TEXT_DISABLED },
  pricezoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderColor: Theme.colors.grey[600],
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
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
  addSeatsBtnTextDisabled: { color: Theme.colors.grey[600] },
  maxReachedText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_PRIMARY,
    paddingVertical: 16,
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
