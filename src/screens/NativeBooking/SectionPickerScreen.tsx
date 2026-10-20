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

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Image,
  Dimensions,
  ScrollView,
  Animated as RNAnimated,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Polygon, Circle, Rect, Text as SvgText } from 'react-native-svg';

import Config from 'react-native-config';
import { useUserStore, useEventDetailsStore } from '@store';
import { Theme } from '@theme';
import { getEventAvailability, reserveBestSeats, reserveSeats } from '../../api/nativeTicketing';
import { getFloorplan, resolveEventGuid, getAllSeatsOverview } from '../../api/teller';
import { offersFor, offersForFlatTheater, eligibleSectionCodes } from '../../utils/tellerParser';
import type { SeatOverview } from '../../utils/tellerParser';
import type { EventAvailability, Floorplan, SectionOffer } from '../../types/ticketing';
import type { MappedEventDate } from '../../api/getEventDetails';
import { RESERVATION_ROUTES, NATIVE_BOOKING_ROUTES } from '../../constants/routes';
import dayjs from 'dayjs';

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
  const eventTitle = useEventDetailsStore((s) => s.content?.title ?? '');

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

  const contentMaxHeight = useRef(new RNAnimated.Value(500)).current;
  const isExpandedRef = useRef(true);

  const expandDrawer = () => {
    isExpandedRef.current = true;
    RNAnimated.spring(contentMaxHeight, { toValue: 500, useNativeDriver: false, damping: 20, stiffness: 180 }).start();
  };
  const collapseDrawer = () => {
    isExpandedRef.current = false;
    RNAnimated.spring(contentMaxHeight, { toValue: 0, useNativeDriver: false, damping: 20, stiffness: 180 }).start();
  };
  const toggleDrawer = () => (isExpandedRef.current ? collapseDrawer() : expandDrawer());

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 5 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderRelease: (_, g) => {
        if (!isExpandedRef.current) return;
        if (g.vy > 0.5 || g.dy > 60) collapseDrawer();
        else expandDrawer();
      },
    }),
  ).current;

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
            (w, h) => {
              if (!cancelled) setImageSize({ width: w, height: h });
            },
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
              (w, h) => {
                if (!cancelled) setImageSize({ width: w, height: h });
              },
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

  const handleAutoSelect = useCallback(
    (offer: SectionOffer) => {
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
            if (run.length === quantity) {
              bestRun = run;
              break;
            }
          } else {
            run = [row[i]];
          }
        }
        if (bestRun.length === quantity) break;
        // Keep longest partial run across rows if we haven't found a full one
        if (run.length > bestRun.length) bestRun = run;
      }

      setSelectedSeatIds(new Set(bestRun.map((s) => s.seatId)));
    },
    [seatOverview, quantity],
  );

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
                fillOpacity={isEligible ? 0.2 : 0.15}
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
                fontFamily="600"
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
                fillOpacity={isTappable ? 0.2 : 1}
                stroke={isSelected ? '#000000' : fill}
                strokeWidth={1}
                onPress={
                  isTappable
                    ? () => {
                        setSelectedSeatIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(seat.seatId)) {
                            next.delete(seat.seatId);
                          } else {
                            next.add(seat.seatId);
                          }
                          return next;
                        });
                      }
                    : undefined
                }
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

  // ─── Active tab for numbered events ─────────────────────────────────────

const renderSortButton = () => (
    <TouchableOpacity style={styles.sortBtn} onPress={() => setSortByPrice((v) => !v)}>
      <Text style={styles.sortText}>{sortByPrice ? 'Φθίνουσα τιμή' : 'Αύξουσα τιμή'}</Text>
      <Text style={styles.sortArrow}>{sortByPrice ? '↓' : '↑'}</Text>
    </TouchableOpacity>
  );

  const THUMB_SIZE = 44;

  // Arena thumbnail: mini SVG of all floorplan polygons, with the offer's section
  // highlighted in zone color and every other section shown in #E9EAEE.
  const renderArenaThumb = (offer: SectionOffer) => {
    if (!floorplan || !imageSize) {
      return <View style={[styles.zoneThumb, { backgroundColor: offer.zone.colorHex + '22' }]} />;
    }
    const scale = Math.min(THUMB_SIZE / imageSize.width, THUMB_SIZE / imageSize.height);
    const dx = (THUMB_SIZE - imageSize.width * scale) / 2;
    const dy = (THUMB_SIZE - imageSize.height * scale) / 2;
    return (
      <View style={styles.zoneThumb}>
        <Svg width={THUMB_SIZE} height={THUMB_SIZE} style={StyleSheet.absoluteFill}>
          {floorplan.sections.map((sec) => {
            const isActive = sec.sectionCode === offer.section.sectionCode;
            const points = sec.points.map((p) => `${p.x * scale + dx},${p.y * scale + dy}`).join(' ');
            return (
              <Polygon
                key={sec.sectionCode}
                points={points}
                fill={isActive ? offer.zone.colorHex : '#E9EAEE'}
                stroke="#fff"
                strokeWidth={0.5}
              />
            );
          })}
        </Svg>
      </View>
    );
  };

  // Theatre/flat thumbnail: mini seat-grid as horizontal rectangles, scaled to fit
  // entirely within the thumb. Zone seats colored in zone color, others grey 300.
  const renderSeatOverviewThumb = (offer: SectionOffer) => {
    if (!seatOverview) {
      return <View style={[styles.zoneThumb, { backgroundColor: offer.zone.colorHex + '22' }]} />;
    }
    const { seats, rowCount, columnCount } = seatOverview;
    if (rowCount === 0 || columnCount === 0) {
      return <View style={[styles.zoneThumb, { backgroundColor: offer.zone.colorHex + '22' }]} />;
    }
    const PAD = 8;
    const STAGE_H = 4;
    const STAGE_GAP = 3;
    const AVAIL_X = THUMB_SIZE - PAD * 2;
    const AVAIL_Y = THUMB_SIZE - PAD * 2 - STAGE_H - STAGE_GAP;
    // Independent steps per axis so the grid fills the available area
    const STEP_X = AVAIL_X / columnCount;
    const STEP_Y = AVAIL_Y / rowCount;
    const RW = Math.max(1, STEP_X * 0.85);
    const RH = Math.max(1, STEP_Y * 0.6);
    const STAGE_W = 20;
    const stageBarX = (THUMB_SIZE - STAGE_W) / 2;
    // Always pin the stage bar at the very bottom inside padding
    const stageBarY = THUMB_SIZE - PAD - STAGE_H;
    return (
      <View style={styles.zoneThumb}>
        <Svg width={THUMB_SIZE} height={THUMB_SIZE} style={StyleSheet.absoluteFill}>
          <Rect
            x={stageBarX}
            y={stageBarY}
            width={STAGE_W}
            height={STAGE_H}
            rx={0}
            fill={Theme.colors.grey[900]}
          />
          {seats.map((seat, i) => {
            if (seat.status === 'na') return null;
            const x = PAD + (seat.columnIndex - 1) * STEP_X + (STEP_X - RW) / 2;
            const y = PAD + (seat.rowIndex - 1) * STEP_Y + (STEP_Y - RH) / 2;
            return (
              <Rect
                key={i}
                x={x}
                y={y}
                width={RW}
                height={RH}
                rx={0.5}
                fill={seat.zoneId === offer.zone.id ? offer.zone.colorHex : Theme.colors.grey[600]}
              />
            );
          })}
        </Svg>
      </View>
    );
  };

  // Non-numbered with static floorplan image: just show the image as the thumb
  const renderFloorplanImageThumb = (offer: SectionOffer) => {
    if (!floorplanImageUrl) {
      return <View style={[styles.zoneThumb, { backgroundColor: offer.zone.colorHex + '22' }]} />;
    }
    return (
      <View style={styles.zoneThumb}>
        <Image
          source={{ uri: floorplanImageUrl }}
          style={[StyleSheet.absoluteFill, { borderRadius: 8 }]}
          resizeMode="cover"
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: offer.zone.colorHex + '44', borderRadius: 8 }]} />
      </View>
    );
  };

  const renderOfferThumbnail = (offer: SectionOffer) => {
    if (floorplan) return renderArenaThumb(offer);
    if (seatOverview) return renderSeatOverviewThumb(offer);
    if (floorplanImageUrl) return renderFloorplanImageThumb(offer);
    return (
      <View
        style={[
          styles.zoneThumb,
          { backgroundColor: offer.zone.colorHex + '22', borderColor: offer.zone.colorHex + '55' },
        ]}
      />
    );
  };

  const FEW_SEATS_THRESHOLD = 10;

  const renderAvailabilityBadge = (availableSeats: number, isSoldOut: boolean) => {
    if (isSoldOut) {
      return (
        <View style={styles.soldOutBadge}>
          <Text style={styles.soldOutText}>Εξαντλήθηκε</Text>
        </View>
      );
    }
    if (availableSeats > 0 && availableSeats <= FEW_SEATS_THRESHOLD) {
      return (
        <View style={styles.fewSeatsBadge}>
          <Text style={styles.fewSeatsText}>Λίγα εισιτήρια</Text>
        </View>
      );
    }
    return null;
  };

  return (
    <View style={styles.root}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top }]}>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {eventTitle || date.venue.name}
          </Text>
          <Text style={styles.headerSubtitle}>
            {dayjs(date.date).format('D MMMM YYYY')}
            {date.time ? `, ${date.time}` : ''}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#703EFF" />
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
        <View style={styles.content}>
          {/* Floorplan fills the screen behind the drawer */}
          <View style={styles.floorplanBg}>
            {(floorplan || seatOverview || floorplanImageUrl) && (
              <View style={styles.floorplanWrapper}>
                {renderFloorplanImage()}
                {renderFloorplan()}
                {renderSeatOverview()}
              </View>
            )}
          </View>

          {/* Custom drawer — overlays floorplan, anchored to bottom */}
          <View style={styles.drawer}>
              {/* Peek section: drag handle — always visible */}
              <View style={styles.peekSection} {...panResponder.panHandlers}>
                <TouchableOpacity
                  onPress={toggleDrawer}
                  activeOpacity={0.8}
                  style={styles.handleRow}
                >
                  <View style={styles.handle} />
                </TouchableOpacity>
              </View>
              {renderSortButton()}

              {/* Scrollable offer list — collapses when drawer is closed */}
              <RNAnimated.View style={{ maxHeight: contentMaxHeight, overflow: 'hidden' }}>
              <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                {isNonNumbered ? (
                  offers.length === 0 ? (
                    <View style={styles.emptyOffers}>
                      <Text style={styles.emptyText}>Δεν υπάρχουν διαθέσιμα εισιτήρια.</Text>
                    </View>
                  ) : (
                    offers.map((offer) => {
                      const qty = quantities[offer.key] ?? 0;
                      const atMax = totalQty >= maxQuantity;
                      const isSoldOut = offer.discount.isSoldOut;
                      return (
                        <View key={offer.key} style={styles.offerRow}>
                          {renderOfferThumbnail(offer)}
                          <View style={styles.offerInfo}>
                            <Text style={styles.offerSectionName}>{offer.zone.name}</Text>
                            {offer.zoneSection.name !== offer.zone.name && (
                              <Text style={styles.offerSubtitle}>{offer.zoneSection.name}</Text>
                            )}
                            <View style={styles.offerPriceRow}>
                              <Text style={styles.offerPriceInline}>
                                {offer.price > 0
                                  ? `${offer.price.toFixed(0)}${availability?.currencySymbol ?? '€'}`
                                  : 'Δωρεάν'}
                              </Text>
                              {/* {renderAvailabilityBadge(offer.zoneSection.availableSeats, isSoldOut)} */}
                            </View>
                          </View>
                          <View style={styles.stepper}>
                            <TouchableOpacity
                              style={[styles.stepBtn, (qty === 0 || isSoldOut) && styles.stepBtnDisabled]}
                              onPress={() =>
                                setQuantities((prev) => ({
                                  ...prev,
                                  [offer.key]: Math.max(0, (prev[offer.key] ?? 0) - 1),
                                }))
                              }
                              disabled={qty === 0 || isSoldOut}
                            >
                              <Text
                                style={[styles.stepBtnText, (qty === 0 || isSoldOut) && styles.stepBtnTextDisabled]}
                              >
                                −
                              </Text>
                            </TouchableOpacity>
                            <Text style={styles.quantityValue}>{qty}</Text>
                            <TouchableOpacity
                              style={[styles.stepBtn, (atMax || isSoldOut) && styles.stepBtnDisabled]}
                              onPress={() =>
                                setQuantities((prev) => ({ ...prev, [offer.key]: (prev[offer.key] ?? 0) + 1 }))
                              }
                              disabled={atMax || isSoldOut}
                            >
                              <Text style={[styles.stepBtnText, (atMax || isSoldOut) && styles.stepBtnTextDisabled]}>
                                +
                              </Text>
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  )
                ) : offers.length === 0 ? (
                  <View style={styles.emptyOffers}>
                    <Text style={styles.emptyText}>
                      Δεν υπάρχουν διαθέσιμες θέσεις για {quantity} {quantity === 1 ? 'εισιτήριο' : 'εισιτήρια'}.
                    </Text>
                  </View>
                ) : (
                  offers.map((offer) => {
                    const isSoldOut = offer.discount.isSoldOut;
                    return (
                      <TouchableOpacity
                        key={offer.key}
                        style={styles.offerRow}
                        onPress={() => (floorplan ? handleOfferTap(offer) : undefined)}
                        disabled={reserving || isSoldOut}
                        activeOpacity={floorplan ? 0.7 : 1}
                      >
                        {renderOfferThumbnail(offer)}
                        <View style={styles.offerInfo}>
                          <Text style={[styles.offerSectionName, isSoldOut && styles.textDisabled]}>
                            {offer.section.name}
                          </Text>
                          <Text style={[styles.offerSubtitle, isSoldOut && styles.textDisabled]}>
                            {offer.zone.name}
                          </Text>
                        </View>
                        <View style={styles.offerRight}>
                          <Text style={[styles.offerPrice, isSoldOut && styles.textDisabled]}>
                            {offer.price > 0
                              ? `${offer.price.toFixed(0)}${availability?.currencySymbol ?? '€'}`
                              : 'Δωρεάν'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
                <View style={{ height: insets.bottom + 90 }} />
              </ScrollView>
              </RNAnimated.View>
          </View>

          {/* Footer — absolutely pinned to bottom of screen */}
          {(isNonNumbered || seatOverview) && !floorplan && (
              <View
                style={[
                  styles.footer,
                  { paddingBottom: insets.bottom + 12, position: 'absolute', bottom: 0, left: 0, right: 0 },
                ]}
              >
                <View style={styles.footerSummary}>
                  {(seatOverview ? selectedSeatIds.size : totalQty) > 0 ? (
                    <>
                      <Text style={styles.footerQty}>
                        {seatOverview ? selectedSeatIds.size : totalQty}{' '}
                        {(seatOverview ? selectedSeatIds.size : totalQty) === 1 ? 'εισιτήριο' : 'εισιτήρια'}
                      </Text>
                      {totalPrice > 0 && (
                        <Text style={styles.footerPrice}>
                          {totalPrice.toFixed(2)}
                          {availability?.currencySymbol ?? '€'}
                        </Text>
                      )}
                    </>
                  ) : (
                    <Text style={styles.footerHint}>Επιλέξτε εισιτήρια</Text>
                  )}
                </View>
                <TouchableOpacity
                  style={[
                    styles.ctaBtn,
                    (reserving || (seatOverview ? selectedSeatIds.size === 0 : totalQty === 0)) &&
                      styles.ctaBtnDisabled,
                  ]}
                  onPress={seatOverview ? handleSubmitOverview : handleSubmitNonNumbered}
                  disabled={reserving || (seatOverview ? selectedSeatIds.size === 0 : totalQty === 0)}
                  activeOpacity={0.8}
                >
                  {reserving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.ctaBtnText}>Συνέχεια</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
        </View>
      )}
    </View>
  );
};

const PURPLE = Theme.colors.purple[500];
const BORDER = Theme.colors.grey[700];
const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_SECONDARY = Theme.colors.grey[800];
const TEXT_MUTED = Theme.colors.grey[600];

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Theme.colors.grey[200] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Theme.colors.grey[700],
    backgroundColor: Theme.colors.white,
  },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    textAlign: 'center',
  },
  headerSubtitle: { fontSize: Theme.fonts.fontSize.caption, color: Theme.colors.grey[800] },
  scroll: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errorText: { fontSize: 15, color: TEXT_SECONDARY, textAlign: 'center', marginBottom: 16 },
  retryBtn: { backgroundColor: PURPLE, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  retryText: { color: '#fff', fontFamily: Theme.fonts.fontFamily.semibold },

  // Floorplan
  floorplanWrapper: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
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
  stageLabel: { fontSize: 9, fontFamily: Theme.fonts.fontFamily.semibold, color: Theme.colors.white },

  // Tabs row (numbered events)
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    gap: 8,
  },
  tabs: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#DCDDE1',
    borderRadius: 6,
    padding: 2,
    gap: 2,
  },
  content: { flex: 1 },
  // Floorplan background (fills screen behind drawer)
  floorplanBg: { flex: 1 },

  // Custom drawer
  drawerWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  drawer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: '75%',
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  peekSection: {
    paddingBottom: 4,
  },
  handleRow: {
    alignItems: 'center',
    paddingVertical: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#DCDDE1',
  },

  // Tabs
  tabActive: { backgroundColor: '#F3EFFF' },
  tabText: { fontSize: 12, color: TEXT_SECONDARY },
  tabTextActive: { fontFamily: Theme.fonts.fontFamily.semibold, color: PURPLE },
  tabBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  tabBadgeText: { fontSize: 11, fontFamily: Theme.fonts.fontFamily.semibold, color: '#fff' },

  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    borderRadius: 4,
    gap: 6,
  },
  // Controls (non-numbered sort row)
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
  },

  // Sort button
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  sortText: { fontSize: 12, fontFamily: Theme.fonts.fontFamily.semibold, color: TEXT_SECONDARY },
  sortArrow: { fontSize: 12, color: TEXT_SECONDARY },

  // Zone thumbnail — shared base
  zoneThumb: {
    width: 44,
    height: 44,
    backgroundColor: Theme.colors.grey[200],
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: 4,
    flexShrink: 0,
  },

  // Offer rows
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: BORDER,
    gap: 10,
  },
  offerInfo: { flex: 1 },
  offerSectionName: { fontSize: 14, fontFamily: Theme.fonts.fontFamily.semibold, color: TEXT_PRIMARY },
  offerSubtitle: { fontSize: 12, color: TEXT_MUTED, marginTop: 2 },
  offerPriceRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  offerPriceInline: { fontSize: 13, fontFamily: Theme.fonts.fontFamily.semibold, color: TEXT_PRIMARY },
  offerRight: { alignItems: 'flex-end', gap: 6 },
  offerPrice: { fontSize: Theme.fonts.fontSize.body2, fontFamily: Theme.fonts.fontFamily.semibold, color: TEXT_PRIMARY },
  textDisabled: { color: TEXT_MUTED },

  // Availability badges
  fewSeatsBadge: {
    backgroundColor: Theme.colors.orange[500],
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  fewSeatsText: { fontSize: 11, fontFamily: '700', color: '#fff' },
  soldOutBadge: {
    backgroundColor: Theme.colors.red[500],
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  soldOutText: { fontSize: 11, fontFamily: '700', color: '#fff' },
  autoSelectText: { fontSize: 12, fontFamily: Theme.fonts.fontFamily.semibold, color: PURPLE },

  // Stepper (non-numbered)
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: { borderColor: '#DCDDE1' },
  stepBtnText: { fontSize: 16, color: PURPLE, lineHeight: 20 },
  stepBtnTextDisabled: { color: TEXT_MUTED },
  quantityValue: { fontSize: 15, fontFamily: '700', color: TEXT_PRIMARY, minWidth: 20, textAlign: 'center' },

  // Remove seat
  removeSeatText: { fontSize: 16, color: TEXT_MUTED, padding: 4 },

  // Empty
  emptyOffers: { padding: 32, alignItems: 'center' },
  emptyText: { fontSize: 14, color: TEXT_MUTED, textAlign: 'center' },

  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
    backgroundColor: Theme.colors.white,
  },
  footerSummary: { flex: 1, marginRight: 16 },
  footerQty: { fontSize: 13, color: TEXT_SECONDARY },
  footerPrice: { fontSize: 16, fontFamily: '700', color: TEXT_PRIMARY, marginTop: 2 },
  footerHint: { fontSize: 13, color: TEXT_MUTED },
  ctaBtn: {
    height: 44,
    paddingHorizontal: 22,
    borderRadius: 22,
    backgroundColor: PURPLE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnDisabled: { backgroundColor: '#C9C3DE' },
  ctaBtnText: { fontSize: 14, fontFamily: Theme.fonts.fontFamily.semibold, color: '#fff' },

  // Reserving overlay (kept for potential future use)
  reservingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  reservingText: { color: Theme.colors.white, fontSize: 15, fontFamily: Theme.fonts.fontFamily.semibold },
});

export default SectionPickerScreen;
