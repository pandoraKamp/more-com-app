/**
 * SectionPickerScreen
 *
 * Shows the event's venue floorplan and a filterable list of section offers
 * for the chosen quantity. The user selects how many tickets they want, then
 * taps a section to proceed.
 *
 * For sections with numbered seats → navigate to SeatViewScreen.
 * For unnumbered sections → reserve best seats and navigate to ReservationScreen.
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon, Circle, Rect, Text as SvgText } from 'react-native-svg';

import Config from 'react-native-config';
import { useUserStore } from '@store';
import { Theme } from '@theme';
import { getEventAvailability, reserveBestSeats, reserveSeats } from '../../api/nativeTicketing';
import { getFloorplan, resolveEventGuid, getAllSeatsOverview } from '../../api/teller';
import { offersFor, offersForFlatTheater, eligibleSectionCodes } from '../../utils/tellerParser';
import type { SeatOverview } from '../../utils/tellerParser';
import type { EventAvailability, Floorplan, SectionOffer } from '../../types/ticketing';
import type { MappedEventDate } from '../../api/getEventDetails';
import { RESERVATION_ROUTES, NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import { PrimaryButton } from '@components/buttons';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const FLOORPLAN_WIDTH = SCREEN_WIDTH - 32;

type Props = {
  navigation: any;
  route: { params: { date: MappedEventDate } };
};

const MAX_QUANTITY_FALLBACK = 10;

const SectionPickerScreen: React.FC<Props> = ({ navigation, route }) => {
  const { date } = route.params;
  const insets = useSafeAreaInsets();
  const lang = useUserStore((s) => s.selectedLanguage?.code ?? 'el');

  const [resolvedGuid, setResolvedGuid] = useState(date.eventGuid);
  const [availability, setAvailability] = useState<EventAvailability | null>(null);
  const [floorplan, setFloorplan] = useState<Floorplan | null>(null);
  const [seatOverview, setSeatOverview] = useState<SeatOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity] = useState(1);
  const [sortByPrice, setSortByPrice] = useState(false);
  const [reserving, setReserving] = useState(false);
  // Per-offer quantities for non-numbered events (keyed by offer.key)
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  // Selected seat ids for the flat-theater numbered overview
  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<number>>(new Set());

  // Floorplan image natural dimensions (fetched on load)
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    // date.eventGuid falls back to numeric eventId when the raw getevents API
    // has no GUID field. Resolve the real GUID from the Teller web events list.
    const resolveGuid = (): Promise<string> => {
      const looksLikeGuid = /^[0-9a-f]{8}-/i.test(date.eventGuid);
      if (looksLikeGuid) return Promise.resolve(date.eventGuid);
      return resolveEventGuid(date.eventGuid).then((g) => g ?? date.eventGuid);
    };

    resolveGuid()
      .then(async (guid) => {
        if (!cancelled) setResolvedGuid(guid);

        // Always fetch availability first
        const avail = await getEventAvailability(guid, lang);
        if (cancelled) return;
        setAvailability(avail);

        if (avail.floorplanImagePath) {
          // Non-numbered event with a static floorplan image
          const base = (Config as any).BASE_URL_HOME_API ?? 'https://www.more.com';
          const imageUrl = `${base}${avail.floorplanImagePath}`;
          Image.getSize(
            imageUrl,
            (w, h) => { if (!cancelled) setImageSize({ width: w, height: h }); },
            () => {},
          );
        } else if (avail.hasNumberedSeats) {
          // Try two-level interactive floorplan first; fall back to flat dot-grid
          try {
            const fp = await getFloorplan(guid);
            if (cancelled) return;
            setFloorplan(fp);
            Image.getSize(
              fp.imageUrl,
              (w, h) => { if (!cancelled) setImageSize({ width: w, height: h }); },
              () => {},
            );
          } catch {
            // Not a multi-level event — fall back to flat seat-overview grid
            const overview = await getAllSeatsOverview(guid, avail.seatSize || 10).catch(() => null);
            if (!cancelled && overview) {
              setSeatOverview(overview);
              // Auto-select 1 consecutive available seat
              const available = overview.seats
                .filter((s) => s.status === 'available' && s.seatId !== 0)
                .sort((a, b) => a.rowIndex - b.rowIndex || a.columnIndex - b.columnIndex);
              if (available.length > 0) setSelectedSeatIds(new Set([available[0].seatId]));
            }
          }
        }
        // Non-numbered event with no floorplan image → show section list only
      })
      .catch((e) => {
        if (!cancelled) setError(e?.message ?? 'Something went wrong');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [date.eventGuid, lang]);

  const maxQuantity = useMemo(() => {
    if (!availability) return MAX_QUANTITY_FALLBACK;
    const cap = availability.maxTicketsPerOrder;
    return cap > 0 ? cap : MAX_QUANTITY_FALLBACK;
  }, [availability]);

  const offers = useMemo(() => {
    if (!availability) return [];
    if (floorplan) return offersFor(availability, floorplan.sections, quantity, sortByPrice);
    return offersForFlatTheater(availability, quantity, sortByPrice);
  }, [availability, floorplan, quantity, sortByPrice]);

  const eligibleCodes = useMemo(() => {
    if (!availability || !floorplan) return new Set<number>();
    return eligibleSectionCodes(availability, floorplan.sections, quantity);
  }, [availability, floorplan, quantity]);

  const handleOfferTap = useCallback(
    async (offer: SectionOffer) => {
      if (reserving) return;

      const isNumbered =
        offer.zoneSection.hasNumberedSeats && !availability?.unnumberedSectionCodes.has(offer.section.sectionCode);

      if (isNumbered) {
        navigation.navigate(NATIVE_BOOKING_ROUTES.SEAT_VIEW, {
          eventId: resolvedGuid,
          offer,
          quantity,
          seatSize: availability?.seatSize ?? 10,
        });
        return;
      }

      // Unnumbered: reserve best seats server-side
      setReserving(true);
      try {
        const result = await reserveBestSeats(
          {
            eventGuid: resolvedGuid,
            zoneId: offer.zone.id,
            seatTypeId: offer.zoneSection.seatTypeId,
            discountId: offer.discount.id,
            quantity,
          },
          lang,
        );
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: result.reservationId,
          sourceStack: 'home',
        });
      } catch (e: any) {
        setError(e?.message ?? 'Could not reserve tickets. Please try again.');
      } finally {
        setReserving(false);
      }
    },
    [availability, resolvedGuid, lang, navigation, quantity, reserving],
  );

  // ─── Floorplan overlay ───────────────────────────────────────────────────

  const floorplanHeight = useMemo(() => {
    if (!imageSize) return 200;
    return (imageSize.height / imageSize.width) * FLOORPLAN_WIDTH;
  }, [imageSize]);

  const scaleX = imageSize ? FLOORPLAN_WIDTH / imageSize.width : 1;
  const scaleY = imageSize ? floorplanHeight / imageSize.height : 1;

  const floorplanImageUrl = useMemo(() => {
    if (!availability?.floorplanImagePath) return null;
    const base = (Config as any).BASE_URL_HOME_API ?? 'https://www.more.com';
    return `${base}${availability.floorplanImagePath}`;
  }, [availability?.floorplanImagePath]);

  // True for any non-numbered event (regardless of whether there's a floorplan image)
  const isNonNumbered = availability != null && !availability.hasNumberedSeats && !floorplan;

  const totalQty = useMemo(() => Object.values(quantities).reduce((s, v) => s + v, 0), [quantities]);

  const totalPrice = useMemo(
    () => offers.reduce((sum, offer) => sum + (quantities[offer.key] ?? 0) * offer.price, 0),
    [offers, quantities],
  );

  const handleAutoSelect = useCallback((offer: SectionOffer) => {
    if (!seatOverview) return;
    // Work directly on the already-fetched overview seats for this zone.
    // Group available seats by row, then find the best consecutive run of `quantity`.
    const available = seatOverview.seats.filter(
      (s) => s.status === 'available' && s.seatId !== 0 && s.zoneId === offer.zone.id,
    );

    // Build rows: rowIndex → sorted columns
    const rows = new Map<number, typeof available>();
    for (const s of available) {
      if (!rows.has(s.rowIndex)) rows.set(s.rowIndex, []);
      rows.get(s.rowIndex)!.push(s);
    }
    for (const row of rows.values()) row.sort((a, b) => a.columnIndex - b.columnIndex);

    // Find the best consecutive run of exactly `quantity` seats in one row
    let bestRun: typeof available = [];
    for (const row of [...rows.values()].sort((a, b) => a[0].rowIndex - b[0].rowIndex)) {
      let run: typeof available = [];
      for (let i = 0; i < row.length; i++) {
        if (run.length === 0 || row[i].columnIndex === run[run.length - 1].columnIndex + 1) {
          run.push(row[i]);
          if (run.length === quantity) { bestRun = run; break; }
        } else {
          run = [row[i]];
        }
      }
      if (bestRun.length === quantity) break;
      // Keep longest partial run across rows if we haven't found a full one
      if (run.length > bestRun.length) bestRun = run;
    }

    setSelectedSeatIds(new Set(bestRun.map((s) => s.seatId)));
  }, [seatOverview, quantity]);

  const handleSubmitOverview = useCallback(async () => {
    if (reserving || selectedSeatIds.size === 0 || !availability) return;
    // Find the offer that matches the first selected seat's zone
    const firstSeat = seatOverview?.seats.find((s) => selectedSeatIds.has(s.seatId));
    if (!firstSeat) return;
    const offer = offers.find((o) => o.zone.id === firstSeat.zoneId);
    if (!offer) return;

    const seatIds = [...selectedSeatIds];
    console.log('[SectionPicker] Reserving seats:', {
      eventGuid: resolvedGuid,
      zoneId: offer.zone.id,
      sectionCode: offer.section.sectionCode,
      seatTypeId: offer.zoneSection.seatTypeId,
      discountId: offer.discount.id,
      discountNumericId: offer.discount.discountId,
      seatIds,
      quantity: seatIds.length,
    });

    setReserving(true);
    try {
      const result = await reserveSeats(
        {
          eventGuid: resolvedGuid,
          sectionCode: offer.section.sectionCode,
          seatTypeId: offer.zoneSection.seatTypeId,
          zoneId: offer.zone.id,
          discountId: offer.discount.id,
          discountNumericId: offer.discount.discountId,
          seatIds,
          quantity: seatIds.length,
        },
        lang,
      );
      console.log('[SectionPicker] Reservation result:', result);
      navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
        reservationId: result.reservationId,
        sourceStack: 'home',
      });
    } catch (e: any) {
      console.error('[SectionPicker] Reserve failed:', e);
      setError(e?.message ?? 'Could not reserve tickets. Please try again.');
    } finally {
      setReserving(false);
    }
  }, [reserving, selectedSeatIds, availability, seatOverview, offers, resolvedGuid, lang, navigation]);

  const handleSubmitNonNumbered = useCallback(async () => {
    if (reserving) return;
    setReserving(true);
    try {
      let firstReservationId: string | null = null;
      for (const offer of offers) {
        const qty = quantities[offer.key] ?? 0;
        if (qty === 0) continue;
        const result = await reserveBestSeats(
          {
            eventGuid: resolvedGuid,
            zoneId: offer.zone.id,
            seatTypeId: offer.zoneSection.seatTypeId,
            discountId: offer.discount.id,
            quantity: qty,
          },
          lang,
        );
        if (!firstReservationId) firstReservationId = result.reservationId;
      }
      if (firstReservationId) {
        navigation.navigate(RESERVATION_ROUTES.RESERVATION, {
          reservationId: firstReservationId,
          sourceStack: 'home',
        });
      }
    } catch (e: any) {
      setError(e?.message ?? 'Could not reserve tickets. Please try again.');
    } finally {
      setReserving(false);
    }
  }, [offers, quantities, reserving, resolvedGuid, lang, navigation]);

  const renderFloorplanImage = () => {
    if (!floorplanImageUrl || !imageSize) return null;
    return (
      <View style={[styles.floorplanContainer, { height: floorplanHeight }]}>
        <Image
          source={{ uri: floorplanImageUrl }}
          style={{ width: FLOORPLAN_WIDTH, height: floorplanHeight }}
          resizeMode="contain"
        />
      </View>
    );
  };

  const renderFloorplan = () => {
    if (!floorplan) return null;
    return (
      <View style={[styles.floorplanContainer, { height: floorplanHeight }]}>
        <Image
          source={{ uri: floorplan.imageUrl }}
          style={{ width: FLOORPLAN_WIDTH, height: floorplanHeight }}
          resizeMode="contain"
        />
        <Svg style={StyleSheet.absoluteFill} width={FLOORPLAN_WIDTH} height={floorplanHeight}>
          {floorplan.sections.map((section) => {
            const isEligible = eligibleCodes.has(section.sectionCode);
            const offer = offers.find((o) => o.section.sectionCode === section.sectionCode);
            const fill = offer?.zone.colorHex ?? section.primaryColorHex;
            const points = section.points.map((p) => `${p.x * scaleX},${p.y * scaleY}`).join(' ');
            return (
              <Polygon
                key={section.sectionCode}
                points={points}
                fill={fill}
                fillOpacity={isEligible ? 0.5 : 0.15}
                stroke={isEligible ? '#FFFFFF' : 'transparent'}
                strokeWidth={1}
                onPress={() => {
                  if (!isEligible) return;
                  const firstOffer = offers.find((o) => o.section.sectionCode === section.sectionCode);
                  if (firstOffer) handleOfferTap(firstOffer);
                }}
              />
            );
          })}
        </Svg>
      </View>
    );
  };

  // ─── Flat-theater seat overview grid ─────────────────────────────────────

  const renderSeatOverview = () => {
    if (!seatOverview || !availability) return null;

    // Build zoneId → hex color map from availability
    const zoneColor: Record<number, string> = {};
    for (const zone of availability.zones) {
      const hex = zone.colorHex.startsWith('#') ? zone.colorHex : `#${zone.colorHex}`;
      for (const sec of zone.sections) {
        // Each seat carries the Teller zoneId (PriceZone.id)
        zoneColor[zone.id] = hex;
      }
    }

    const { seats, rowCount, columnCount, stageText, stageStartRow } = seatOverview;
    if (rowCount === 0 || columnCount === 0) return null;

    const DOT = 8;
    const GAP = 3;
    const STEP = DOT + GAP;

    // No extra space needed — the stage bar is rendered AT the on-stage seat level,
    // behind the corner dots. The dots appear on top of the bar since circles are
    // drawn after the Rect in SVG order.
    const getCy = (rowIndex: number) => (rowIndex - 1) * STEP + DOT / 2;

    const onStageSeatsList = stageStartRow != null ? seats.filter((s) => s.isOnStage) : [];
    const stageMinRow = onStageSeatsList.length > 0 ? Math.min(...onStageSeatsList.map((s) => s.rowIndex)) : 0;
    const stageMaxRow = onStageSeatsList.length > 0 ? Math.max(...onStageSeatsList.map((s) => s.rowIndex)) : 0;
    // Bar spans from top of first on-stage circle to bottom of last
    const stageBarY = stageMinRow > 0 ? (stageMinRow - 1) * STEP : 0;
    const STAGE_BAR_H = stageMaxRow > 0 ? (stageMaxRow - 1) * STEP + DOT - stageBarY : 22;

    const gridW = columnCount * STEP;
    const gridH = (rowCount - 1) * STEP + DOT;
    const scale = Math.min(1, FLOORPLAN_WIDTH / gridW);
    const svgW = gridW * scale;
    const svgH = gridH * scale;

    const label = stageText ?? 'ΣΚΗΝΗ';
    const stageBarX = gridW * 0.2;
    const stageBarW = gridW * 0.6;
    const FALLBACK_BAR_H = 30; // height + marginTop for the fallback View bar
    const containerHeight = stageStartRow == null ? svgH + FALLBACK_BAR_H : svgH;

    return (
      <View style={[styles.floorplanContainer, { height: containerHeight }]}>
        <Svg width={svgW} height={svgH} viewBox={`0 0 ${gridW} ${gridH}`}>
          {/* Stage bar rendered first so on-stage dots appear on top of it */}
          {stageStartRow != null && (
            <>
              <Rect
                x={stageBarX}
                y={stageBarY}
                width={stageBarW}
                height={STAGE_BAR_H}
                rx={4}
                fill={Theme.colors.darkBlue[200]}
              />
              <SvgText
                x={gridW / 2}
                y={stageBarY + STAGE_BAR_H / 2 + 4}
                fontSize={10}
                fontWeight="600"
                fill={Theme.colors.white}
                textAnchor="middle"
              >
                {label}
              </SvgText>
            </>
          )}
          {/* Seat dots rendered after the bar so they appear on top */}
          {seats.map((seat, i) => {
            const cx = (seat.columnIndex - 1) * STEP + DOT / 2;
            const cy = getCy(seat.rowIndex);
            const isSelected = selectedSeatIds.has(seat.seatId);
            let fill: string;
            if (isSelected) fill = Theme.colors.yellow[200];
            else if (seat.status === 'na') fill = '#E5E7EB';
            else if (seat.status === 'taken' || seat.status === 'unavailable') fill = '#CCCCCC';
            else fill = zoneColor[seat.zoneId] ?? '#CCCCCC';
            const isTappable = seat.status === 'available' && seat.seatId !== 0;
            return (
              <Circle
                key={i}
                cx={cx}
                cy={cy}
                r={DOT / 2}
                fill={fill}
                stroke={isSelected ? '#000000' : 'none'}
                strokeWidth={isSelected ? 1 : 0}
                onPress={isTappable ? () => {
                  setSelectedSeatIds((prev) => {
                    const next = new Set(prev);
                    if (next.has(seat.seatId)) {
                      next.delete(seat.seatId);
                    } else {
                      next.add(seat.seatId);
                    }
                    return next;
                  });
                } : undefined}
              />
            );
          })}
        </Svg>
        {stageStartRow == null && (
          <View style={[styles.stageBar, { width: svgW * 0.6, marginTop: 8 }]}>
            <Text style={styles.stageLabel}>{label}</Text>
          </View>
        )}
      </View>
    );
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <View style={[styles.root, { paddingBottom: insets.bottom }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={8}>
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {date.venue.name}
          </Text>
          <Text style={styles.headerSubtitle}>
            {date.date}
            {date.time ? `, ${date.time}` : ''}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Theme.colors.purple[500]} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setError(null);
              setLoading(true);
            }}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Floorplan / seat overview */}
          {(floorplan || seatOverview || floorplanImageUrl) && (
            <View style={styles.floorplanWrapper}>
              {renderFloorplanImage()}
              {renderFloorplan()}
              {renderSeatOverview()}
            </View>
          )}

          {isNonNumbered ? (
            /* ── Non-numbered: per-zone quantity steppers ── */
            <>
              {offers.length > 1 ? (
                <View style={styles.controls}>
                  <TouchableOpacity style={styles.sortBtn} onPress={() => setSortByPrice((v) => !v)}>
                    <Text style={styles.sortText}>{sortByPrice ? 'Αύξουσα τιμή ↑' : 'Ταξινόμηση'}</Text>
                  </TouchableOpacity>
                </View>
              ) : null}

              {offers.length === 0 ? (
                <View style={styles.emptyOffers}>
                  <Text style={styles.emptyText}>Δεν υπάρχουν διαθέσιμα εισιτήρια.</Text>
                </View>
              ) : (
                offers.map((offer) => {
                  const qty = quantities[offer.key] ?? 0;
                  const atMax = totalQty >= maxQuantity;
                  return (
                    <View key={offer.key} style={styles.offerRow}>
                      <View style={[styles.zoneColorBar, { backgroundColor: offer.zone.colorHex }]} />
                      <View style={styles.offerInfo}>
                        <Text style={styles.offerSectionName}>{offer.zone.name}</Text>
                        {offer.zoneSection.name !== offer.zone.name && (
                          <Text style={styles.offerZoneName}>{offer.zoneSection.name}</Text>
                        )}
                        <Text style={styles.offerZoneName}>
                          {offer.price > 0
                            ? `${offer.price.toFixed(0)}${availability?.currencySymbol ?? '€'}`
                            : 'Δωρεάν'}
                        </Text>
                      </View>
                      <View style={styles.stepper}>
                        <TouchableOpacity
                          style={[styles.stepBtn, qty === 0 && styles.stepBtnDisabled]}
                          onPress={() =>
                            setQuantities((prev) => ({ ...prev, [offer.key]: Math.max(0, (prev[offer.key] ?? 0) - 1) }))
                          }
                          disabled={qty === 0}
                        >
                          <Text style={styles.stepBtnText}>−</Text>
                        </TouchableOpacity>
                        <Text style={styles.quantityValue}>{qty}</Text>
                        <TouchableOpacity
                          style={[styles.stepBtn, atMax && styles.stepBtnDisabled]}
                          onPress={() =>
                            setQuantities((prev) => ({ ...prev, [offer.key]: (prev[offer.key] ?? 0) + 1 }))
                          }
                          disabled={atMax}
                        >
                          <Text style={styles.stepBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })
              )}
            </>
          ) : (
            /* ── Numbered: two-level floorplan OR flat-theater dot grid ── */
            <>
              <View style={styles.controls}>
                <TouchableOpacity style={styles.sortBtn} onPress={() => setSortByPrice((v) => !v)}>
                  <Text style={styles.sortText}>{sortByPrice ? 'Αύξουσα τιμή ↑' : 'Ταξινόμηση'}</Text>
                </TouchableOpacity>
              </View>

              {offers.length === 0 ? (
                <View style={styles.emptyOffers}>
                  <Text style={styles.emptyText}>
                    Δεν υπάρχουν διαθέσιμες θέσεις για {quantity} {quantity === 1 ? 'εισιτήριο' : 'εισιτήρια'}.
                  </Text>
                </View>
              ) : (
                offers.map((offer) => (
                  <TouchableOpacity
                    key={offer.key}
                    style={styles.offerRow}
                    onPress={() => floorplan ? handleOfferTap(offer) : undefined}
                    disabled={reserving}
                    activeOpacity={floorplan ? 0.7 : 1}
                  >
                    <View style={[styles.zoneColorBar, { backgroundColor: offer.zone.colorHex }]} />
                    <View style={styles.offerInfo}>
                      <Text style={styles.offerSectionName}>{offer.section.name}</Text>
                      <Text style={styles.offerZoneName}>{offer.zone.name}</Text>
                    </View>
                    <Text style={styles.offerPrice}>
                      {offer.price > 0 ? `${offer.price.toFixed(0)}${availability?.currencySymbol ?? '€'}` : 'Δωρεάν'}
                    </Text>
                    {offer.zoneSection.hasNumberedSeats &&
                    !availability?.unnumberedSectionCodes.has(offer.section.sectionCode) ? (
                      <TouchableOpacity
                        style={styles.autoSelectBtn}
                        onPress={() => floorplan ? handleOfferTap(offer) : handleAutoSelect(offer)}
                        disabled={reserving}
                      >
                        <Text style={styles.autoSelectText}>Αυτόμ. επιλογή</Text>
                      </TouchableOpacity>
                    ) : null}
                  </TouchableOpacity>
                ))
              )}
            </>
          )}
        </ScrollView>
      )}

      {/* Bottom bar — non-numbered stepper events and flat-theater dot-grid events only */}
      {!loading && !error && (isNonNumbered || seatOverview) && !floorplan && (
        <View style={styles.bottomBar}>
          <PrimaryButton
            onPress={seatOverview ? handleSubmitOverview : handleSubmitNonNumbered}
            isDisabled={reserving || (seatOverview ? selectedSeatIds.size === 0 : totalQty === 0)}
            primaryLabel={'Continue'}
            fitContent
          />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.white },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { fontSize: 15, color: Theme.colors.darkBlue[600], textAlign: 'center', marginBottom: 16 },
  retryBtn: {
    backgroundColor: Theme.colors.purple[500],
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryText: { color: Theme.colors.white, fontWeight: '600' },

  // Floorplan
  floorplanWrapper: { paddingHorizontal: 16, paddingTop: 16 },
  floorplanContainer: {
    width: FLOORPLAN_WIDTH,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: 'transparent',
    alignItems: 'center',
  },

  // Stage
  stageBar: {
    height: 22,
    borderRadius: 4,
    backgroundColor: Theme.colors.darkBlue[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageLabel: { fontSize: 9, fontWeight: '600', color: Theme.colors.white },

  // Controls
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.grey?.[200] ?? '#E5E7EB',
    gap: 12,
  },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quantityLabel: { fontSize: 13, color: Theme.colors.darkBlue[600] },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[300],
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: { borderColor: Theme.colors.darkBlue[200] },
  stepBtnText: { fontSize: 16, color: Theme.colors.darkBlue[700], lineHeight: 20 },
  quantityValue: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.darkBlue[800],
    minWidth: 20,
    textAlign: 'center',
  },
  sortBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: Theme.colors.darkBlue[200],
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  sortText: { fontSize: 13, color: Theme.colors.darkBlue[600] },

  // Offer rows
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.gray?.[100] ?? '#F3F4F6',
    gap: 10,
  },
  zoneColorBar: { width: 4, height: 36, borderRadius: 2 },
  offerInfo: { flex: 1 },
  offerSectionName: { fontSize: 14, fontWeight: '600', color: Theme.colors.darkBlue[800] },
  offerZoneName: { fontSize: 12, color: Theme.colors.darkBlue[500], marginTop: 2 },
  offerPrice: { fontSize: 14, fontWeight: '700', color: Theme.colors.darkBlue[800] },
  autoSelectBtn: {
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  autoSelectText: { fontSize: 12, fontWeight: '600', color: Theme.colors.white },

  // Empty
  emptyOffers: { padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 14, color: Theme.colors.darkBlue[500], textAlign: 'center' },

  // Non-numbered bottom bar
  bottomBar: {
    alignItems: 'flex-end',
    paddingHorizontal: 16,
  },
  bottomQty: { fontSize: 13, color: Theme.colors.darkBlue[600] },
  bottomPrice: { fontSize: 16, fontWeight: '700', color: Theme.colors.darkBlue[800], marginTop: 2 },
  bookBtn: {
    backgroundColor: Theme.colors.purple[500],
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 12,
    minWidth: 120,
    alignItems: 'center',
  },
  bookBtnText: { fontSize: 15, fontWeight: '700', color: Theme.colors.white },

  // Reserving overlay
  reservingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  reservingText: { color: Theme.colors.white, fontSize: 15, fontWeight: '600' },
});

export default SectionPickerScreen;
