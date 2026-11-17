import React, { useMemo, useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import { useT } from '@transifex/react';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useEventDetailsStore, useReservationStore, useUserStore } from '@store';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import type { BottomSheetRef } from '@components/BottomSheet';
import EventUsefulInfoSheet from '../../EventDetails/components/EventUsefulInfoSheet';
import EventDateSelectionSheet from './EventDateSelectionSheet';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../../mappings/getEventDetails';

const BONE = Theme.colors.grey[600];

type Props = {
  date: MappedEventDate;
  eventTitle: string;
  onBack: () => void;
  snapAnim?: Animated.Value;
  loading?: boolean;
  onLayout?: (height: number) => void;
  /** Renders inline (no absolute positioning), locked to snapped state, no pills */
  solid?: boolean;
  onDiscountCodePress?: () => void;
  onDateConfirmed?: (date: MappedEventDate) => void;
  selectedSeatCount?: number;
};

// Fallback so interpolations work even without snapAnim (e.g. SeatViewScreen)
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
  const subtitle = `${dayjs(date.date).locale(selectedLanguage).format('D MMM YYYY')}${date.time ? `, ${date.time}` : ''}`;

  // ─── Header container ─────────────────────────────────────────────────────
  // Only horizontal layout + visual properties animate — vertical position is fixed
  const headerMarginH = anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const headerRadius = anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  const headerShadow = anim.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0] });
  const headerElev = anim.interpolate({ inputRange: [0, 1], outputRange: [4, 0] });

  // ─── Title cross-fade (simultaneous so there's no empty gap) ─────────────
  const leftTitleOpacity = anim.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' });
  const centerTitleOpacity = anim.interpolate({ inputRange: [0.45, 0.9], outputRange: [0, 1], extrapolate: 'clamp' });

  // ─── Pills ────────────────────────────────────────────────────────────────
  const pillShadowOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0] });
  const pillElevation = anim.interpolate({ inputRange: [0, 1], outputRange: [4, 0] });
  const pillBorderWidth = anim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] });

  // ─── Right-side divider ───────────────────────────────────────────────────
  const dividerOpacity = anim.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] });

  return (
    <Animated.View
      style={[
        solid ? styles.solidWrapper : styles.absoluteWrapper,
        {
          backgroundColor: anim.interpolate({
            inputRange: [0, 1],
            outputRange: ['rgba(255,255,255,0)', Theme.colors.white],
          }),
        },
      ]}
      onLayout={onLayout ? (e) => onLayout(e.nativeEvent.layout.height) : undefined}
    >
      {/* ─── Header bar ──────────────────────────────────────────────────── */}
      <Animated.View
        style={[
          styles.header,
          {
            marginTop: insets.top,
            marginHorizontal: headerMarginH,
            borderRadius: headerRadius,
            shadowOpacity: headerShadow,
            elevation: headerElev,
          },
        ]}
      >
        {/* Left: back chevron + title */}
        <View style={styles.left}>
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
                containerStyle={{ marginTop: 5 }}
              />
            </View>
          ) : !loading ? (
            <Animated.View style={[styles.leftTitleRow, { opacity: leftTitleOpacity }]}>
              <Spacer spacing={12} horizontal />
              <View style={styles.titleBlock}>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {title}
                </Text>
                <Text style={styles.headerSubtitle} numberOfLines={1}>
                  {subtitle}
                </Text>
              </View>
            </Animated.View>
          ) : null}
        </View>

        {/* Centered title — skeleton for non-numbered loading, real text (fades in) when loaded */}
        {loading && solid ? (
          <View style={styles.centeredTitle} pointerEvents="none">
            <SkeletonContent
              isLoading
              boneColor={BONE}
              layout={[{ key: 'st', width: 160, height: 14, borderRadius: 4 }]}
              containerStyle={{ alignItems: 'center' }}
            />
            <SkeletonContent
              isLoading
              boneColor={BONE}
              layout={[{ key: 'ss', width: 110, height: 12, borderRadius: 4 }]}
              containerStyle={{ marginTop: 5, alignItems: 'center', marginBottom: 10 }}
            />
          </View>
        ) : !loading ? (
          <Animated.View style={[styles.centeredTitle, { opacity: centerTitleOpacity }]} pointerEvents="none">
            <Text style={[styles.headerTitle, { width: '100%', textAlign: 'center' }]} numberOfLines={1}>
              {title}
            </Text>
            <Text style={[styles.headerSubtitle, { width: '100%', textAlign: 'center' }]} numberOfLines={1}>
              {subtitle}
            </Text>
          </Animated.View>
        ) : null}

        {/* Right icons */}
        <View style={styles.actionsWrapper}>
          {loading && solid ? (
            <SkeletonContent
              isLoading
              boneColor={BONE}
              layout={[{ key: 'icon', width: 24, height: 24, borderRadius: 4 }]}
              containerStyle={{ width: 24 }}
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
        </View>
      </Animated.View>

      {/* Pills */}
      {!solid ? (
        <View style={styles.pillsRow}>
          {loading ? (
            <>
              <SkeletonContent
                isLoading
                boneColor={BONE}
                layout={[{ key: 'sp1', width: 110, height: 32, borderRadius: 4 }]}
                containerStyle={{ alignSelf: 'flex-start' }}
              />
              <SkeletonContent
                isLoading
                boneColor={BONE}
                layout={[{ key: 'sp2', width: 110, height: 32, borderRadius: 4 }]}
                containerStyle={{ alignSelf: 'flex-start' }}
              />
            </>
          ) : (
            <>
              <Animated.View
                style={[
                  styles.pillWrap,
                  { shadowOpacity: pillShadowOpacity, elevation: pillElevation, borderWidth: pillBorderWidth },
                ]}
              >
                <TouchableOpacity style={styles.pill}>
                  <Text style={styles.pillText}>{t('Find my seats')}</Text>
                </TouchableOpacity>
              </Animated.View>
              {showDiscountCode ? (
                <Animated.View
                  style={[
                    styles.pillWrap,
                    { shadowOpacity: pillShadowOpacity, elevation: pillElevation, borderWidth: pillBorderWidth },
                  ]}
                >
                  <TouchableOpacity style={styles.pill} onPress={onDiscountCodePress}>
                    <Text style={styles.pillText}>{t('Discount code')}</Text>
                  </TouchableOpacity>
                </Animated.View>
              ) : null}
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
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  absoluteWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  solidWrapper: {
    backgroundColor: Theme.colors.white,
    borderBottomColor: Theme.colors.grey[600],
    borderBottomWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 7,
    paddingBottom: 10,
    backgroundColor: Theme.colors.white,
    shadowColor: Theme.colors.black,
    shadowOffset: { height: 2, width: 0 },
    shadowRadius: 2,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  leftTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  titleBlock: {
    flexShrink: 1,
  },
  centeredTitle: {
    position: 'absolute',
    left: 88,
    right: 88,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  headerSubtitle: {
    fontSize: Theme.fonts.fontSize.overline,
    color: Theme.colors.grey[800],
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
  // Animated outer wrapper: carries shadow + animated border
  pillWrap: {
    borderRadius: 24,
    borderColor: Theme.colors.grey[600],
    shadowColor: Theme.colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 2,
  },
  // Inner touchable: always white so it's never transparent under the border
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: Theme.colors.white,
    borderRadius: 24,
  },
  pillText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  skeletonTitleBlock: {
    marginLeft: 12,
  },
});

export default NativeBookingHeader;
