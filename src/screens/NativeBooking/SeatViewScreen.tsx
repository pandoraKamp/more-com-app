/**
 * SeatViewScreen
 *
 * Displays the seat grid for one section. Seats are pre-selected on load
 * using a grouped consecutive-run strategy. The user can toggle individual
 * seats, then tap "Continue" to validate and reserve.
 *
 * On successful reservation → navigate to ReservationScreen.
 * On failure (seats taken) → reload the seat map and clear selection.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  Dimensions,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Text as SvgText, Rect } from 'react-native-svg';
import { GestureDetector, Gesture, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useUserStore } from '@store';
import { Theme } from '@theme';
import { getSectionSeats } from '../../api/teller';
import { validateSeats, reserveSeats } from '../../api/nativeTicketing';
import { buildSeatGrid, preselectSeats } from '../../utils/tellerParser';
import type { TicketSeat, SeatGrid, SectionOffer } from '../../types/ticketing';
import { RESERVATION_ROUTES } from '../../constants/routes';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const CELL_SIZE = 22;
const SEAT_RADIUS = 9;
const MIN_SCALE = 0.2;
const MAX_SCALE = 3.0;

type Props = {
  navigation: any;
  route: {
    params: {
      eventId: string;
      offer: SectionOffer;
      quantity: number;
      seatSize: number;
    };
  };
};

// ─── Seat colour logic ────────────────────────────────────────────────────────

function getSeatColor(
  seat: TicketSeat,
  selectedIds: Set<number>,
  zoneColorHex: string,
): string {
  if (seat.status === 'taken' || seat.status === 'unavailable') {
    return '#CCCCCC';
  }
  if (seat.zoneId !== parseInt(String(seat.zoneId), 10)) return '#CCCCCC'; // wrong zone — shouldn't happen
  if (selectedIds.has(seat.seatId)) return Theme.colors.yellow[500];
  return zoneColorHex;
}

// ─── SeatGrid SVG renderer ────────────────────────────────────────────────────

interface SeatGridSvgProps {
  grid: SeatGrid;
  selectedIds: Set<number>;
  zoneColorHex: string;
  onSeatPress: (seat: TicketSeat) => void;
}

const SeatGridSvg: React.FC<SeatGridSvgProps> = React.memo(
  ({ grid, selectedIds, zoneColorHex, onSeatPress }) => {
    const totalWidth = (grid.positionCount + 1) * CELL_SIZE;
    const totalHeight = (grid.lines.length + 1) * CELL_SIZE;

    return (
      <Svg width={totalWidth} height={totalHeight}>
        {grid.lines.map((line, lineIdx) => {
          const cy = (lineIdx + 1) * CELL_SIZE;
          // Row label on the left
          const label = line.label ? (
            <SvgText
              key={`lbl-${lineIdx}`}
              x={CELL_SIZE * 0.5}
              y={cy + 4}
              fontSize={8}
              fill={Theme.colors.darkBlue[400]}
              textAnchor="middle"
            >
              {line.label.replace(/^\D+/, '')}
            </SvgText>
          ) : null;

          const seatCircles = [...line.byPosition.entries()].map(([pos, seat]) => {
            const cx = (pos + 1) * CELL_SIZE; // +1 for row-label column offset
            const fill = getSeatColor(seat, selectedIds, zoneColorHex);
            const isTappable = seat.status === 'available';

            return (
              <Circle
                key={seat.seatId}
                cx={cx}
                cy={cy}
                r={SEAT_RADIUS}
                fill={fill}
                onPress={isTappable ? () => onSeatPress(seat) : undefined}
              />
            );
          });

          return (
            <React.Fragment key={lineIdx}>
              {label}
              {seatCircles}
            </React.Fragment>
          );
        })}
        {/* Stage label at the bottom */}
        <Rect
          x={CELL_SIZE}
          y={(grid.lines.length + 0.2) * CELL_SIZE}
          width={(grid.positionCount - 1) * CELL_SIZE}
          height={CELL_SIZE * 0.7}
          fill={Theme.colors.darkBlue[200]}
          rx={4}
        />
        <SvgText
          x={totalWidth / 2}
          y={(grid.lines.length + 0.65) * CELL_SIZE}
          fontSize={9}
          fill={Theme.colors.darkBlue[600]}
          textAnchor="middle"
        >
          STAGE
        </SvgText>
      </Svg>
    );
  },
);

// ─── Main screen ──────────────────────────────────────────────────────────────

const SeatViewScreen: React.FC<Props> = ({ navigation, route }) => {
  const { eventId, offer, quantity, seatSize } = route.params;
  const insets = useSafeAreaInsets();
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');

  const [grid, setGrid] = useState<SeatGrid | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [reserving, setReserving] = useState(false);

  // Pan + zoom shared values — initial scale is set to fit-to-screen after grid loads
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const seatMap = await getSectionSeats(eventId, offer.section.sectionCode, seatSize);
      const g = buildSeatGrid(seatMap, offer.section.stagePosition);
      setGrid(g);

      // Auto-select seats
      const preselected = preselectSeats(g, offer.zone.id, quantity);
      setSelectedIds(new Set(preselected.map((s) => s.seatId)));

      // Fit grid to screen width on first load (leave a small margin)
      const gridW = (g.positionCount + 1) * CELL_SIZE;
      const fitScale = Math.min(1, (SCREEN_WIDTH - 32) / gridW);
      scale.value = fitScale;
      savedScale.value = fitScale;
    } catch (e: any) {
      setError(e?.message ?? 'Could not load seats');
    } finally {
      setLoading(false);
    }
  }, [eventId, offer, quantity, seatSize]);

  useEffect(() => { load(); }, [load]);

  const toggleSeat = useCallback((seat: TicketSeat) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(seat.seatId)) {
        next.delete(seat.seatId);
      } else if (next.size < quantity) {
        next.add(seat.seatId);
      }
      return next;
    });
  }, [quantity]);

  const canContinue = selectedIds.size === quantity && !reserving;

  const handleContinue = useCallback(async () => {
    if (!canContinue || !grid) return;
    setReserving(true);

    try {
      // 1. Validate seats
      const seatDiscounts: Record<number, number> = {};
      for (const seatId of selectedIds) {
        seatDiscounts[seatId] = offer.discount.discountNumericId ?? offer.discount.discountId;
      }
      console.log('[SeatView] validateSeats payload:', { eventId, seatDiscounts });
      const isValid = await validateSeats(eventId, seatDiscounts);
      console.log('[SeatView] validateSeats result:', isValid);

      if (!isValid) {
        // Seats taken — reload
        Alert.alert(
          'Θέσεις μη διαθέσιμες',
          'Κάποιες από τις θέσεις σας έχουν ήδη κρατηθεί. Παρακαλώ επιλέξτε ξανά.',
          [{ text: 'ΟΚ', onPress: load }],
        );
        return;
      }

      // 2. Reserve
      const reservePayload = {
        eventGuid: eventId,
        sectionCode: offer.section.sectionCode,
        seatTypeId: offer.zoneSection.seatTypeId,
        zoneId: offer.zone.id,
        discountId: offer.discount.id,
        discountNumericId: offer.discount.discountId,
        seatIds: [...selectedIds],
        quantity,
      };
      console.log('[SeatView] reserveSeats payload:', reservePayload);
      const result = await reserveSeats(reservePayload, lang);
      console.log('[SeatView] reserveSeats result:', result);

      navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
        reservationId: result.reservationId,
        sourceStack: 'home',
      });
    } catch (e: any) {
      console.error('[SeatView] error:', e?.response?.status, e?.response?.data, e?.message);
      const msg = e?.message ?? '';
      if (msg.includes('409') || msg.includes('taken') || msg.includes('9007')) {
        Alert.alert(
          'Θέσεις μη διαθέσιμες',
          'Κάποιες από τις θέσεις σας έχουν μόλις κρατηθεί. Παρακαλώ επιλέξτε ξανά.',
          [{ text: 'ΟΚ', onPress: load }],
        );
      } else {
        Alert.alert('Σφάλμα', 'Δεν ήταν δυνατή η κράτηση. Παρακαλώ δοκιμάστε ξανά.');
      }
    } finally {
      setReserving(false);
    }
  }, [canContinue, eventId, grid, lang, load, navigation, offer, quantity, selectedIds]);

  // ─── Pinch/Pan gestures ───────────────────────────────────────────────────

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = Math.min(MAX_SCALE, Math.max(MIN_SCALE, savedScale.value * e.scale));
    })
    .onEnd(() => {
      savedScale.value = scale.value;
    });

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = savedTranslateX.value + e.translationX;
      translateY.value = savedTranslateY.value + e.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composed = Gesture.Simultaneous(pinch, pan);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  // ─── Selected seats summary ────────────────────────────────────────────────

  const selectedSeats = useMemo(() => {
    if (!grid) return [];
    const all: TicketSeat[] = [];
    for (const line of grid.lines) {
      for (const [, seat] of line.byPosition) {
        if (selectedIds.has(seat.seatId)) all.push(seat);
      }
    }
    return all;
  }, [grid, selectedIds]);

  const total = selectedSeats.length * offer.price;
  const symbol = '€';

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={[styles.root, { paddingBottom: insets.bottom }]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={8}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{offer.section.name}</Text>
            <Text style={styles.headerSubtitle}>{offer.zone.name} · {offer.price.toFixed(0)}{symbol}</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={Theme.colors.purple[500]} />
          </View>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={load}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : grid ? (
          <>
            {/* Seat grid with pan/zoom */}
            <View style={styles.gridContainer}>
              <GestureDetector gesture={composed}>
                <Animated.View style={animatedStyle}>
                  <SeatGridSvg
                    grid={grid}
                    selectedIds={selectedIds}
                    zoneColorHex={offer.zone.colorHex}
                    onSeatPress={toggleSeat}
                  />
                </Animated.View>
              </GestureDetector>
            </View>

            {/* Selected seats chips */}
            {selectedSeats.length > 0 && (
              <ScrollView
                horizontal
                style={styles.selectedRow}
                contentContainerStyle={styles.selectedRowContent}
                showsHorizontalScrollIndicator={false}
              >
                {selectedSeats.map((seat) => (
                  <TouchableOpacity
                    key={seat.seatId}
                    style={styles.seatChip}
                    onPress={() => toggleSeat(seat)}
                  >
                    <Text style={styles.seatChipText}>
                      {seat.rowLabel}{seat.seatLabel}
                    </Text>
                    <Text style={styles.seatChipX}>×</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}

            {/* Bottom bar */}
            <View style={styles.bottomBar}>
              <View>
                <Text style={styles.totalLabel}>
                  {selectedSeats.length} {selectedSeats.length === 1 ? 'εισιτήριο' : 'εισιτήρια'}
                </Text>
                <Text style={styles.totalAmount}>
                  Σύνολο {total.toFixed(0)}{symbol}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.continueBtn, !canContinue && styles.continueBtnDisabled]}
                onPress={handleContinue}
                disabled={!canContinue}
              >
                {reserving ? (
                  <ActivityIndicator color={Theme.colors.white} />
                ) : (
                  <Text style={styles.continueBtnText}>Συνέχεια</Text>
                )}
              </TouchableOpacity>
            </View>
          </>
        ) : null}
      </View>
    </GestureHandlerRootView>
  );
};

// ─── Legend item ──────────────────────────────────────────────────────────────

const LegendItem: React.FC<{ color: string; label: string }> = ({ color, label }) => (
  <View style={legendStyles.item}>
    <View style={[legendStyles.dot, { backgroundColor: color }]} />
    <Text style={legendStyles.label}>{label}</Text>
  </View>
);

const legendStyles = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  label: { fontSize: 11, color: Theme.colors.darkBlue[600] },
});

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.grey?.[200] ?? '#E5E7EB',
    backgroundColor: Theme.colors.white,
  },
  backBtn: { padding: 4, marginRight: 8 },
  backArrow: { fontSize: 28, color: Theme.colors.darkBlue[700], lineHeight: 32 },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: Theme.colors.darkBlue[800] },
  headerSubtitle: { fontSize: 13, color: Theme.colors.darkBlue[500], marginTop: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { fontSize: 15, color: Theme.colors.darkBlue[600], textAlign: 'center', marginBottom: 16 },
  retryBtn: {
    backgroundColor: Theme.colors.purple[500],
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: { color: Theme.colors.white, fontWeight: '600' },

  // Grid
  gridContainer: {
    flex: 1,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.grey?.[50] ?? '#FAFAFA',
  },

  // Legend
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.colors.grey?.[200] ?? '#E5E7EB',
  },

  // Selected chips
  selectedRow: {
    maxHeight: 44,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.colors.grey?.[100] ?? '#F3F4F6',
  },
  selectedRowContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  seatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.purple[50],
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
  },
  seatChipText: { fontSize: 12, fontWeight: '600', color: Theme.colors.purple[700] },
  seatChipX: { fontSize: 12, color: Theme.colors.purple[500] },

  // Bottom bar
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.colors.grey?.[200] ?? '#E5E7EB',
    backgroundColor: Theme.colors.white,
  },
  totalLabel: { fontSize: 12, color: Theme.colors.darkBlue[500] },
  totalAmount: { fontSize: 16, fontWeight: '700', color: Theme.colors.darkBlue[800], marginTop: 2 },
  continueBtn: {
    backgroundColor: Theme.colors.purple[500],
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 120,
    alignItems: 'center',
  },
  continueBtnDisabled: {
    backgroundColor: Theme.colors.darkBlue[200],
  },
  continueBtnText: { fontSize: 15, fontWeight: '700', color: Theme.colors.white },
});

export default SeatViewScreen;
