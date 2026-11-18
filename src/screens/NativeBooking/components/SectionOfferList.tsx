import React, { useMemo } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';

import SectionOfferRow from './SectionOfferRow';

import type { SeatOverview } from '../../../utils/tellerParser';
import type { SectionOffer } from '../../../types/ticketing';
import { useBooking, useEventData } from '../helpers/SectionPickerContext';
import { useStableCallback } from '../helpers/useStableCallback';

type Props = {
  /** Content height (including the footer), for the drawer's resting height. */
  onContentSizeChange: (w: number, h: number) => void;
  /** Kept up to date with the scroll offset, so SnapDrawer knows when the list is at its top. */
  scrollYRef: React.MutableRefObject<number>;
  /** Bottom space so the last row clears the cart bar. */
  footerHeight: number;
};

/** Zones with fewer than half their seats left. One pass over all seats. */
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
    if (n > 0 && (free.get(zoneId) ?? 0) / n < 0.5) limited.add(zoneId);
  }
  return limited;
}

/**
 * The drawer's section list. It is the drawer's scroller itself (SnapDrawer gets
 * scrollable={false}) — nested in a ScrollView it would not virtualize.
 */
const SectionOfferList: React.FC<Props> = ({ onContentSizeChange, scrollYRef, footerHeight }) => {
  const {
    offers,
    hasTwoLevelFloorplan,
    currencySymbol,
    reserving,
    floorplan,
    seatOverview,
    imageSize,
    floorplanImageUrl,
  } = useEventData();
  const { onOfferTap, handleSelectOffer } = useBooking();

  // On a floorplan (or for unnumbered sections) the screen decides where a tap goes;
  // a numbered section of a flat venue opens its detail in place.
  // Stable identity: rows are memoized.
  const handleRowPress = useStableCallback((o: SectionOffer) => {
    if (floorplan || !o.zoneSection.hasNumberedSeats) onOfferTap(o);
    else handleSelectOffer(o);
  });

  const limitedZones = useMemo(() => limitedZoneIds(seatOverview), [seatOverview]);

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
          isLimitedTickets={limitedZones.has(item.zone.id)}
          onPress={handleRowPress}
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
};

const styles = StyleSheet.create({
  list: { flex: 1 },
});

export default SectionOfferList;
