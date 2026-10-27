import React, { useRef } from 'react';
import { View, Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import { useT } from '@transifex/react';

import { IconButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import type { BottomSheetRef } from '@components/BottomSheet';
import EventUsefulInfoSheet from '../../EventDetails/components/EventUsefulInfoSheet';
import EventDateSelectionSheet from './EventDateSelectionSheet';

import { Theme } from '@theme';
import type { MappedEventDate } from '../../../api/getEventDetails';

type Props = {
  date: MappedEventDate;
  eventTitle: string;
  onBack: () => void;
  snapAnim?: Animated.Value;
};

// Fallback so interpolations work even without snapAnim (e.g. SeatViewScreen)
const ZERO = new Animated.Value(0);

const NativeBookingHeader: React.FC<Props> = ({ date, eventTitle, onBack, snapAnim }) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const infoSheetRef = useRef<BottomSheetRef>(null);
  const dateSheetRef = useRef<BottomSheetRef>(null);

  const anim = snapAnim ?? ZERO;

  const title = eventTitle || date.venue.name;
  const subtitle = `${dayjs(date.date).format('D MMMM YYYY')}${date.time ? `, ${date.time}` : ''}`;

  // ─── Header container ─────────────────────────────────────────────────────
  // Only horizontal layout + visual properties animate — vertical position is fixed
  const headerMarginH = anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] });
  const headerRadius  = anim.interpolate({ inputRange: [0, 1], outputRange: [24, 0] });
  const headerShadow  = anim.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0] });
  const headerElev    = anim.interpolate({ inputRange: [0, 1], outputRange: [4, 0] });

  // ─── Title cross-fade (simultaneous so there's no empty gap) ─────────────
  const leftTitleOpacity   = anim.interpolate({ inputRange: [0, 0.45], outputRange: [1, 0], extrapolate: 'clamp' });
  const centerTitleOpacity = anim.interpolate({ inputRange: [0.45, 0.9], outputRange: [0, 1], extrapolate: 'clamp' });

  // ─── Pills ────────────────────────────────────────────────────────────────
  const pillShadowOpacity = anim.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0] });
  const pillElevation     = anim.interpolate({ inputRange: [0, 1], outputRange: [4, 0] });
  const pillBorderWidth   = anim.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0, 0, 1] });

  // ─── Right-side divider ───────────────────────────────────────────────────
  const dividerOpacity = anim.interpolate({ inputRange: [0, 0.4, 1], outputRange: [1, 0, 0] });

  return (
    <>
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
        {/* Left: back chevron + left-aligned title (fades out when snapped) */}
        <View style={styles.left}>
          <IconButton name={'chevron-left'} size={24} onPress={onBack} color={Theme.colors.darkBlue[900]} />
          <Animated.View style={[styles.leftTitleRow, { opacity: leftTitleOpacity }]}>
            <Spacer spacing={12} horizontal />
            <View style={styles.titleBlock}>
              <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>{subtitle}</Text>
            </View>
          </Animated.View>
        </View>

        {/* Centered title — absolutely positioned, fades in when snapped */}
        <Animated.View style={[styles.centeredTitle, { opacity: centerTitleOpacity }]} pointerEvents="none">
          <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>{subtitle}</Text>
        </Animated.View>

        {/* Right icons: divider fades out when snapped */}
        <View style={styles.actionsWrapper}>
          <Animated.View style={[styles.divider, { opacity: dividerOpacity }]} />
          <Spacer spacing={6} horizontal />
          <IconButton name={'info'} size={24} onPress={() => infoSheetRef.current?.show()} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={8} horizontal />
          <IconButton name={'calendar'} size={24} onPress={() => dateSheetRef.current?.show()} color={Theme.colors.darkBlue[900]} />
        </View>
      </Animated.View>

      {/* Pills — animated shadow→border as drawer snaps */}
      <View style={styles.pillsRow}>
        <Animated.View style={[styles.pillWrap, { shadowOpacity: pillShadowOpacity, elevation: pillElevation, borderWidth: pillBorderWidth }]}>
          <TouchableOpacity style={styles.pill}>
            <Text style={styles.pillText}>{t('Find my seats')}</Text>
          </TouchableOpacity>
        </Animated.View>
        <Animated.View style={[styles.pillWrap, { shadowOpacity: pillShadowOpacity, elevation: pillElevation, borderWidth: pillBorderWidth }]}>
          <TouchableOpacity style={styles.pill}>
            <Text style={styles.pillText}>{t('Discount code')}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      <EventUsefulInfoSheet ref={infoSheetRef} />
      <EventDateSelectionSheet ref={dateSheetRef} />
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 8,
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
    left: 0,
    right: 0,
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
});

export default NativeBookingHeader;
