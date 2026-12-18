import React, { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import BottomSheet, { type BottomSheetRef } from '@components/BottomSheet';
import Spacer from '@components/Spacer';
import Stepper from '@components/Stepper';
import CustomSwitch from '@components/switch/CustomSwitch';
import { PrimaryButton } from '@components/buttons';
import { MoreIcons } from '@components/icons';
import PriceRangeSlider, { type PriceRange } from '@components/PriceRangeSlider';

import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';
import type { SeatFilters } from '../../../store/useSectionPickerStore';
import { buildPriceHistogram } from '../helpers/seatFilters';
import Divider from '@components/Divider';

export type FindSeatsSheetRef = {
  /** Opens the sheet, seeded with the current filters. `context` names the zone/section being searched. */
  show: (context?: { zoneName: string; sectionName: string } | null) => void;
  hide: () => void;
};

type Props = {
  /**
   * 'sections': a floorplan with sections — the button only saves the filters,
   * which are applied once a section is opened.
   * 'grid': a seat grid is on screen — the button applies them right away.
   */
  mode: 'sections' | 'grid';
  /** Every zone x section offer of the event (prices + available seats). */
  offers: SectionOffer[];
  currency: string;
  maxQuantity: number;
  initial: SeatFilters | null;
  onApply: (filters: SeatFilters) => void;
  /**
   * Whether these filters find anything here: seats on a seat grid, matching
   * sections on a floorplan. Checked live; with no results the sheet shows a
   * warning and the button is disabled.
   */
  hasResults: (filters: SeatFilters) => boolean;
};

const DEFAULT_QUANTITY = 2;

const FindSeatsSheet = forwardRef<FindSeatsSheetRef, Props>(
  ({ mode, offers, currency, maxQuantity, initial, onApply, hasResults }, ref) => {
    const t = useT();
    const sheetRef = useRef<BottomSheetRef>(null);
    const histogram = useMemo(() => buildPriceHistogram(offers), [offers]);
    const fullRange: PriceRange = histogram ? [histogram.min, histogram.max] : [0, 0];
    const [quantity, setQuantity] = useState(DEFAULT_QUANTITY);
    const [range, setRange] = useState<PriceRange>(fullRange);
    // The user's choice; only counts with more than one ticket (see `together`).
    const [wantsTogether, setWantsTogether] = useState(false);
    const [context, setContext] = useState<{ zoneName: string; sectionName: string } | null>(null);

    useImperativeHandle(ref, () => ({
      show: (ctx) => {
        setContext(ctx ?? null);
        setQuantity(Math.min(initial?.quantity ?? DEFAULT_QUANTITY, maxQuantity));
        setWantsTogether(initial?.together ?? false);
        setRange(
          initial?.priceMin != null && initial.priceMax != null
            ? [Math.max(initial.priceMin, fullRange[0]), Math.min(initial.priceMax, fullRange[1])]
            : fullRange,
        );
        sheetRef.current?.show();
      },
      hide: () => sheetRef.current?.hide(),
    }));

    // "Seats together" needs at least two tickets. The choice is kept, so it comes
    // back when the count goes back up.
    const canBeTogether = quantity > 1;
    const together = canBeTogether && wantsTogether;

    // The full range isn't a filter: stored as null so the pill stays neutral.
    const isFullRange = range[0] <= fullRange[0] && range[1] >= fullRange[1];
    const draft: SeatFilters = {
      quantity,
      priceMin: isFullRange ? null : range[0],
      priceMax: isFullRange ? null : range[1],
      together,
    };
    const noResults = !hasResults(draft);

    const handleApply = () => {
      if (noResults) return;
      onApply(draft);
      sheetRef.current?.hide();
    };

    const rangeText =
      range[0] === range[1] ? `${range[0]}${currency}` : `${range[0]}${currency} – ${range[1]}${currency}`;
    const noResultsText = together
      ? t('No other {count} seats together found at {range}. Try without “Seats together” or another price range.', {
          count: quantity,
          range: rangeText,
        })
      : t('No {count} seats found at {range}. Try fewer tickets or another price range.', {
          count: quantity,
          range: rangeText,
        });

    const subtitle = context
      ? t('We are searching in {zone} · {section}.', { zone: context.zoneName, section: context.sectionName })
      : mode === 'sections'
      ? t('We show you the sections that match — you choose where.')
      : t('We will choose the best available seats for you.');

    const buttonLabel =
      mode === 'sections' ? t('Show me the sections') : t('Add {count} seats here', { count: quantity });

    const hasRange = histogram != null && histogram.max > histogram.min;

    return (
      <BottomSheet ref={sheetRef} title={t('Find my seats')}>
        <Spacer spacing={8} />
        <Text style={styles.subtitle}>{subtitle}</Text>
        <Spacer spacing={16} />
        <View style={styles.row}>
          <Text style={styles.label}>{t('Tickets')}</Text>
          <Stepper
            value={quantity}
            min={1}
            max={maxQuantity}
            onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
            onIncrement={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
          />
        </View>

        {hasRange && histogram ? (
          <>
            <Spacer spacing={16} />
            <Divider />
            <Spacer spacing={16} />
            <Text style={styles.label}>{t('Price range')}</Text>
            <Spacer spacing={16} />
            <PriceRangeSlider
              points={histogram.points}
              min={histogram.min}
              max={histogram.max}
              value={range}
              onChange={setRange}
              currency={currency}
              inBottomSheet
            />
          </>
        ) : null}
        <Spacer spacing={16} />
        <Divider />
        {/* <Spacer spacing={16} />
        <View style={styles.togetherCard}>
          <Text style={[styles.label, !canBeTogether && styles.labelDisabled]}>{t('Seats together')}</Text>
          <CustomSwitch isOn={together} onToggle={setWantsTogether} disabled={!canBeTogether} />
        </View> */}

        {noResults ? (
          <View style={styles.alert}>
            <MoreIcons name="warning-sign" size={24} color={Theme.colors.red[500]} />
            <Text style={styles.alertText}>{noResultsText}</Text>
          </View>
        ) : null}

        <Spacer spacing={16} />
        <PrimaryButton primaryLabel={buttonLabel} onPress={handleApply} isDisabled={noResults} />
      </BottomSheet>
    );
  },
);

const styles = StyleSheet.create({
  subtitle: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginTop: 16,
    paddingVertical: 13,
    paddingLeft: 8,
    paddingRight: 16,
    borderWidth: 1,
    borderColor: Theme.colors.red[500],
    borderRadius: 8,
    backgroundColor: Theme.colors.red[50],
  },
  alertText: {
    flex: 1,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  labelDisabled: {
    color: Theme.colors.darkBlue[200],
  },
  togetherCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 8,
  },
});

export default FindSeatsSheet;
