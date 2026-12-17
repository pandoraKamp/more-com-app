import React, { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import SectionOfferRow from './SectionOfferRow';

import type { SeatOverview } from '../../../utils/tellerParser';
import type { SectionOffer } from '../../../types/ticketing';
import { useBooking, useEventData, type EventData } from '../helpers/SectionPickerContext';
import { useStableCallback } from '../helpers/useStableCallback';
import { hasFewSeatsLeft, isLowAvailabilityRatio, sectionSeatsLeft } from '../helpers/lowAvailability';

type Props = {
  /** Content height (including the footer), for the drawer's resting height. */
  onContentSizeChange: (w: number, h: number) => void;
  /** Kept up to date with the scroll offset, so SnapDrawer knows when the list is at its top. */
  scrollYRef: React.MutableRefObject<number>;
  /** Bottom space so the last row clears the cart bar. */
  footerHeight: number;
};

/**
 * Zones nearly sold out (same threshold as the event-level check, see
 * helpers/lowAvailability), when the seat map is loaded. One pass over all seats.
 */
function limitedZoneIds(seatOverview: SeatOverview | null): Set<number> {
  const limited = new Set<number>();
  if (!seatOverview) return limited;
  const total = new Map<number, number>();
  const free = new Map<number, number>();
  for (const s of seatOverview.seats) {
    if (s.status === 'na') continue;
    total.set(s.zoneId, (total.get(s.zoneId) ?? 0) + 1);
    if (s.status === 'available') free.set(s.zoneId, (free.get(s.zoneId) ?? 0) + 1);
  }
  for (const [zoneId, n] of total) {
    if (isLowAvailabilityRatio(free.get(zoneId) ?? 0, n)) limited.add(zoneId);
  }
  return limited;
}

/**
 * The drawer's section list. It is the drawer's scroller itself (SnapDrawer gets
 * scrollable={false}) — nested in a ScrollView it would not virtualize.
 */
const SectionOfferList: React.FC<Props> = (props) => {
  const eventData = useEventData();
  const { onOfferTap, handleSelectOffer } = useBooking();

  // On a floorplan (or for unnumbered sections) the screen decides where a tap goes;
  // a numbered section of a flat venue opens its detail in place.
  // Stable identity: the list below and its rows are memoized.
  const handleRowPress = useStableCallback((o: SectionOffer) => {
    if (eventData.floorplan || !o.zoneSection.hasNumberedSeats) onOfferTap(o);
    else handleSelectOffer(o);
  });

  return <OfferFlatList {...props} eventData={eventData} onRowPress={handleRowPress} />;
};

/**
 * The list itself. Memoized on props that don't change with the selection or the
 * cart, so it doesn't re-render on every seat toggle — it stays mounted (hidden)
 * behind a selected section's detail.
 */
const OfferFlatList = React.memo(
  ({
    eventData,
    onRowPress,
    onContentSizeChange,
    scrollYRef,
    footerHeight,
  }: Props & { eventData: EventData; onRowPress: (offer: SectionOffer) => void }) => {
    const {
      availability,
      offers,
      hasTwoLevelFloorplan,
      currencySymbol,
      reserving,
      floorplan,
      seatOverview,
      imageSize,
      floorplanImageUrl,
    } = eventData;
    const limitedZones = useMemo(() => limitedZoneIds(seatOverview), [seatOverview]);

    /**
     * Per row: a floorplan section by its seats left across its zones; a flat venue's
     * zone by its share of free seats when the seat map is loaded, else its seats left.
     */
    const isRowLimited = (offer: SectionOffer) => {
      if (floorplan) return hasFewSeatsLeft(sectionSeatsLeft(availability, offer.section.seatTypeId));
      if (seatOverview) return limitedZones.has(offer.zone.id);
      return hasFewSeatsLeft(offer.zoneSection.availableSeats);
    };

    return (
      <FlatList
        data={offers}
        keyExtractor={(o) => o.key}
        renderItem={({ item }) => (
          <SectionOfferRow
            offer={item}
            hasTwoLevelFloorplan={hasTwoLevelFloorplan}
            currencySymbol={currencySymbol}
            reserving={reserving}
            floorplan={floorplan}
            seatOverview={seatOverview}
            imageSize={imageSize}
            floorplanImageUrl={floorplanImageUrl}
            isLimitedTickets={isRowLimited(item)}
            onPress={onRowPress}
          />
        )}
        // Rows vary in height (badges), so no getItemLayout — the drawer's resting
        // height tracks the real content size instead.
        onContentSizeChange={onContentSizeChange}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollYRef.current = e.nativeEvent.contentOffset.y;
        }}
        ListFooterComponent={<View style={{ height: footerHeight }} />}
        style={styles.list}
        bounces={false}
        showsVerticalScrollIndicator={false}
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
      />
    );
  },
);

const styles = StyleSheet.create({
  list: { flex: 1 },
});

export default SectionOfferList;
