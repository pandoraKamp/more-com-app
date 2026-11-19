import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity, useWindowDimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useEventDetailsStore, useReservationStore, useUserStore } from '@store';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';
import type { BottomSheetRef } from '@components/BottomSheet';
import EventUsefulInfoSheet from '../../EventDetails/components/EventUsefulInfoSheet';
import EventDateSelectionSheet from './EventDateSelectionSheet';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../../mappings/getEventDetails';

const BONE = Theme.colors.grey[600];
// Must match styles.header.paddingHorizontal and the Spacer before the title block.
const HEADER_PAD_H = 12;
const TITLE_GAP = 12;
// At rest the header looks like a card inset from the screen edges by this much.
const CARD_INSET = 16;
// Minimum space kept between the centred title and the divider/icons.
const TITLE_ICONS_GAP = 8;

type Props = {
  date: MappedEventDate;
  eventTitle: string;
  onBack: () => void;
  /**
   * 0 = drawer at rest (floating card header), 1 = drawer snapped (flat full-width bar).
   * Every style driven by this is a transform or an opacity, so it can be animated
   * with the native driver — SnapDrawer drives it via its `nativeSnapAnim` prop.
   */
  snapAnim?: Animated.Value;
  loading?: boolean;
  onLayout?: (height: number) => void;
  /** Renders inline (no absolute positioning), locked to snapped state, no pills */
  solid?: boolean;
  onDiscountCodePress?: () => void;
  onDateConfirmed?: (date: MappedEventDate) => void;
  selectedSeatCount?: number;
  /** Shows the "Find my seats" pill; omitted on venues without a seat grid. */
  onFindSeatsPress?: () => void;
  /** Summary of the active "Find my seats" filters, e.g. "2 together · 45–55€". Turns the pill purple. */
  findSeatsSummary?: string | null;
  /** Clears the "Find my seats" filters (the × on the active pill). */
  onFindSeatsClear?: () => void;
};

// Fallback so interpolations work even without snapAnim
const ZERO = new Animated.Value(0);
const ONE = new Animated.Value(1);

const NativeBookingHeader: React.FC<Props> = ({
  date,
  eventTitle,
  onBack,
  snapAnim,
  loading = false,
  onLayout,
  solid = false,
  onDiscountCodePress,
  onDateConfirmed,
  selectedSeatCount = 0,
  onFindSeatsPress,
  findSeatsSummary,
  onFindSeatsClear,
}) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const infoSheetRef = useRef<BottomSheetRef>(null);
  const dateSheetRef = useRef<BottomSheetRef>(null);
  const dates = useEventDetailsStore((state) => state.dates);
  const campaigns = useEventDetailsStore((state) => state.campaigns);
  const coupon = useReservationStore((state) => state.activatedCoupon);
  const selectedLanguage = useUserStore((state) => state.selectedLanguage.code);
  const showDiscountCode = useMemo(() => campaigns.length > 0 && !coupon, [campaigns, coupon]);
  const showCalendar = useMemo(() => dates.length > 1, [dates]);
  const anim = solid ? ONE : snapAnim ?? ZERO;
  const title = eventTitle || date.venue.name;
  const subtitle = `${dayjs(date.date).locale(selectedLanguage).format('D MMM YYYY')}${
    date.time ? `, ${date.time}` : ''
  }`;

  // ─── Header morph: card -> flat bar ───────────────────────────────────────
  // Nothing here changes layout. The bar is always full width; the "card" look is
  // a separate rounded, shadowed layer that fades out, while a full-bleed white
  // layer fades in. Content slides outward by CARD_INSET instead of the bar's
  // margins animating — layout animation was what desynced from the title slide.
  //
  // Layout is the *resting* (inset) geometry, and the snap moves content outward.
  // That way the title's truncation width is computed for the narrowest state, so
  // it can never run into the icons — the other way round, the 2x16px inset was a
  // transform the truncation didn't know about.
  const whiteOpacity = anim;
  const cardOpacity = useMemo(() => anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }), [anim]);
  const leftInsetX = useMemo(() => anim.interpolate({ inputRange: [0, 1], outputRange: [0, -CARD_INSET] }), [anim]);
  const rightInsetX = useMemo(() => anim.interpolate({ inputRange: [0, 1], outputRange: [0, CARD_INSET] }), [anim]);

  // ─── Title slide (left -> centre) ────────────────────────────────────────
  // One title, no crossfade: each line glides from its resting position to the
  // centre of the snapped bar. The bar's width never changes, so these
  // measurements are stable for the whole snap.
  const { width: windowW } = useWindowDimensions();
  const titleShift = useRef(new Animated.Value(0)).current;
  const subtitleShift = useRef(new Animated.Value(0)).current;
  const titleRowXRef = useRef(0);
  const titleWRef = useRef(0);
  const subtitleWRef = useRef(0);
  const actionsXRef = useRef(0);

  const updateTitleShift = useCallback(() => {
    // Where the lines start when snapped: the layout padding includes CARD_INSET,
    // and the snap slides the left group back out by the same amount.
    const snappedStartX = HEADER_PAD_H + titleRowXRef.current + TITLE_GAP;
    // Left edge of the divider/icons when snapped (they slide outward by CARD_INSET).
    const snappedActionsX = actionsXRef.current > 0 ? actionsXRef.current + CARD_INSET : windowW;
    const shiftFor = (w: number) => {
      if (w <= 0) return 0;
      const centred = (windowW - w) / 2 - snappedStartX;
      // Stop short of the icons: a long title centres as far as it can.
      const maxShift = snappedActionsX - TITLE_ICONS_GAP - w - snappedStartX;
      return Math.max(0, Math.min(centred, maxShift));
    };
    titleShift.setValue(shiftFor(titleWRef.current));
    subtitleShift.setValue(shiftFor(subtitleWRef.current));
  }, [windowW, titleShift, subtitleShift]);

  useEffect(updateTitleShift, [updateTitleShift]);

  const titleX = useMemo(() => Animated.multiply(anim, titleShift), [anim, titleShift]);
  const subtitleX = useMemo(() => Animated.multiply(anim, subtitleShift), [anim, subtitleShift]);

  // ─── Pills: shadow layer fades out, border layer fades in ────────────────
  const pillShadowOpacity = cardOpacity;
  const pillBorderOpacity = useMemo(
    () => anim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] }),
    [anim],
  );

  // ─── Right-side divider ───────────────────────────────────────────────────
  const dividerOpacity = useMemo(() => anim.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] }), [anim]);

  // An active pill (filters applied) is purple with an always-visible purple outline.
  const renderPill = (label: string, onPress?: () => void, active = false, onClear?: () => void) => (
    <View style={styles.pillWrap}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.pillBase, active && styles.pillActiveBg]} />
      {/* Container isolates the shadow's elevation: on Android, elevation only reorders
          siblings, so nested here it can't draw over the label. */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.pillShadow,
            active && styles.pillActiveBg,
            { opacity: pillShadowOpacity },
          ]}
        />
      </View>
      <View style={styles.pillRow}>
        <TouchableOpacity style={[styles.pill, active && onClear && styles.pillWithClear]} onPress={onPress}>
          <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
        </TouchableOpacity>
        {active && onClear ? (
          <TouchableOpacity
            style={styles.pillClear}
            onPress={onClear}
            hitSlop={{ top: 8, bottom: 8, left: 4, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel={t('Clear filters')}
          >
            <MoreIcons name="cross" size={12} color={Theme.colors.purple[500]} />
          </TouchableOpacity>
        ) : null}
      </View>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.pillBorder,
          active ? styles.pillActiveBorder : { opacity: pillBorderOpacity },
        ]}
      />
    </View>
  );

  return (
    <View
      style={solid ? styles.solidWrapper : styles.absoluteWrapper}
      onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout.height) : undefined}
    >
      {/* Full-bleed white behind header + pills, fades in as the drawer snaps */}
      {!solid ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, styles.white, { opacity: whiteOpacity }]}
        />
      ) : null}

      {/* ─── Header bar ──────────────────────────────────────────────────── */}
      <View style={[styles.header, { marginTop: insets.top }]}>
        {/* Floating-card look at rest; fades out as the bar goes flat */}
        {!solid ? (
          <View pointerEvents="none" style={styles.headerCardSlot}>
            <Animated.View style={[styles.headerCard, { opacity: cardOpacity }]} />
          </View>
        ) : null}

        {/* Left: back chevron + title */}
        <Animated.View style={[styles.left, { transform: [{ translateX: leftInsetX }] }]}>
          <IconButton name={'chevron-left'} size={24} onPress={onBack} color={Theme.colors.darkBlue[900]} />
          {loading && !solid ? (
            <View style={styles.skeletonTitleBlock}>
              <SkeletonContent
                isLoading
                boneColor={BONE}
                layout={[{ key: 'st', width: 177, height: 14, borderRadius: 4 }]}
              />
              <SkeletonContent
                isLoading
                boneColor={BONE}
                layout={[{ key: 'ss', width: 118, height: 12, borderRadius: 4 }]}
                containerStyle={styles.skeletonSecondLine}
              />
            </View>
          ) : !loading ? (
            <View
              style={styles.leftTitleRow}
              onLayout={(e) => {
                titleRowXRef.current = e.nativeEvent.layout.x;
                updateTitleShift();
              }}
            >
              <Spacer spacing={TITLE_GAP} horizontal />
              <View style={styles.titleBlock}>
                <Animated.Text
                  style={[styles.headerTitle, styles.titleLine, { transform: [{ translateX: titleX }] }]}
                  numberOfLines={1}
                  onLayout={(e) => {
                    titleWRef.current = e.nativeEvent.layout.width;
                    updateTitleShift();
                  }}
                >
                  {title}
                </Animated.Text>
                <Animated.Text
                  style={[styles.headerSubtitle, styles.titleLine, { transform: [{ translateX: subtitleX }] }]}
                  numberOfLines={1}
                  onLayout={(e) => {
                    subtitleWRef.current = e.nativeEvent.layout.width;
                    updateTitleShift();
                  }}
                >
                  {subtitle}
                </Animated.Text>
              </View>
            </View>
          ) : null}
        </Animated.View>

        {/* Centered skeleton while a solid (non-numbered) header loads */}
        {loading && solid ? (
          <View style={styles.centeredTitle} pointerEvents="none">
            <SkeletonContent
              isLoading
              boneColor={BONE}
              layout={[{ key: 'st', width: 160, height: 14, borderRadius: 4 }]}
              containerStyle={styles.centeredSkeletonLine}
            />
            <SkeletonContent
              isLoading
              boneColor={BONE}
              layout={[{ key: 'ss', width: 110, height: 12, borderRadius: 4 }]}
              containerStyle={styles.centeredSkeletonSecondLine}
            />
          </View>
        ) : null}

        {/* Right icons */}
        <Animated.View
          style={[styles.actionsWrapper, { transform: [{ translateX: rightInsetX }] }]}
          onLayout={(e) => {
            actionsXRef.current = e.nativeEvent.layout.x;
            updateTitleShift();
          }}
        >
          {loading && solid ? (
            <SkeletonContent
              isLoading
              boneColor={BONE}
              layout={[{ key: 'icon', width: 24, height: 24, borderRadius: 4 }]}
              containerStyle={styles.iconSkeleton}
            />
          ) : !loading ? (
            <>
              <Animated.View style={[styles.divider, { opacity: dividerOpacity }]} />
              <Spacer spacing={6} horizontal />
              <IconButton
                name={'info'}
                size={24}
                onPress={() => infoSheetRef.current?.show()}
                color={Theme.colors.darkBlue[900]}
              />
              <Spacer spacing={8} horizontal />
              {showCalendar ? (
                <IconButton
                  name={'calendar'}
                  size={24}
                  onPress={() => dateSheetRef.current?.show()}
                  color={Theme.colors.darkBlue[900]}
                />
              ) : null}
            </>
          ) : null}
        </Animated.View>
      </View>

      {/* Pills */}
      {!solid ? (
        <View style={styles.pillsRow}>
          {loading ? (
            <>
              <SkeletonContent
                isLoading
                boneColor={BONE}
                layout={[{ key: 'sp1', width: 110, height: 32, borderRadius: 4 }]}
                containerStyle={styles.pillSkeleton}
              />
              <SkeletonContent
                isLoading
                boneColor={BONE}
                layout={[{ key: 'sp2', width: 110, height: 32, borderRadius: 4 }]}
                containerStyle={styles.pillSkeleton}
              />
            </>
          ) : (
            <>
              {onFindSeatsPress
                ? renderPill(
                    findSeatsSummary || t('Find my seats'),
                    onFindSeatsPress,
                    !!findSeatsSummary,
                    onFindSeatsClear,
                  )
                : null}
              {showDiscountCode ? renderPill(t('Discount code'), onDiscountCodePress) : null}
            </>
          )}
        </View>
      ) : null}

      <EventUsefulInfoSheet ref={infoSheetRef} />
      <EventDateSelectionSheet
        ref={dateSheetRef}
        currentDate={date}
        selectedSeatCount={selectedSeatCount}
        onDateConfirmed={onDateConfirmed ?? (() => {})}
      />
    </View>
  );
};

// Shadowed layers sit inside their own plain container (headerCardSlot, the pill
// shadow wrapper). Android only reorders *siblings* by elevation, so that keeps the
// shadow from drawing over the content without giving the content an elevation —
// a transparent, rounded view with elevation renders its shadow as a grey fill.
const CARD_ELEVATION = 4;

const styles = StyleSheet.create({
  absoluteWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    // Android status bar is translucent, so the header needs a little offset.
    // Padding (not margin): onLayout reports a view's height without its own
    // margin, so a margin here made the measured header 8px short and the screen
    // laid the floorplan out under the pills. Padding also keeps the white snap
    // background covering the offset.
    paddingTop: Platform.OS === 'ios' ? 0 : 8,
  },
  solidWrapper: {
    backgroundColor: Theme.colors.white,
    borderBottomColor: Theme.colors.grey[600],
    borderBottomWidth: 1,
  },
  white: {
    backgroundColor: Theme.colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: HEADER_PAD_H + CARD_INSET,
    paddingTop: 7,
    paddingBottom: 10,
  },
  headerCardSlot: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: CARD_INSET,
    right: CARD_INSET,
  },
  headerCard: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    backgroundColor: Theme.colors.white,
    shadowColor: Theme.colors.black,
    shadowOffset: { height: 2, width: 0 },
    shadowRadius: 2,
    shadowOpacity: 0.15,
    elevation: CARD_ELEVATION,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    overflow: 'visible',
  },
  leftTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    overflow: 'visible',
  },
  titleBlock: {
    flexShrink: 1,
    overflow: 'visible',
  },
  // Shrink-wrap each line to its text so its measured width is the real text width.
  titleLine: {
    alignSelf: 'flex-start',
  },
  centeredTitle: {
    position: 'absolute',
    left: 88,
    right: 88,
    alignItems: 'center',
  },
  centeredSkeletonLine: { alignItems: 'center' },
  centeredSkeletonSecondLine: { marginTop: 5, alignItems: 'center', marginBottom: 10 },
  skeletonSecondLine: { marginTop: 5 },
  iconSkeleton: { width: 24 },
  headerTitle: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  headerSubtitle: {
    fontSize: Theme.fonts.fontSize.overline,
    color: Theme.colors.grey[800],
    includeFontPadding: false,
  },
  actionsWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 12,
  },
  divider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: Theme.colors.grey[600],
  },
  pillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  pillSkeleton: { alignSelf: 'flex-start' },
  pillWrap: {
    borderRadius: 24,
  },
  // Plain white backing, visible once the shadow layer has faded out.
  pillBase: {
    borderRadius: 24,
    backgroundColor: Theme.colors.white,
  },
  // White + shadow; fades out as the drawer snaps.
  pillShadow: {
    borderRadius: 24,
    backgroundColor: Theme.colors.white,
    shadowColor: Theme.colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 2,
    shadowOpacity: 0.15,
    elevation: CARD_ELEVATION,
  },
  pill: {
    paddingHorizontal: 17,
    paddingVertical: 7,
    borderRadius: 24,
  },
  // 1px outline that fades in once the bar is flat.
  pillBorder: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pillWithClear: {
    paddingRight: 8,
  },
  pillClear: {
    width: 22,
    height: 22,
    borderRadius: 11,
    marginRight: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.purple[100],
  },
  pillTextActive: {
    color: Theme.colors.purple[500],
  },
  pillActiveBg: {
    backgroundColor: Theme.colors.purple[50],
  },
  pillActiveBorder: {
    borderColor: Theme.colors.purple[500],
  },
  pillText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  skeletonTitleBlock: {
    marginLeft: 12,
  },
});

export default NativeBookingHeader;
