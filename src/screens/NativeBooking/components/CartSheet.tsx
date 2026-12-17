import React, { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';

import type { OverviewSeat } from '../../../utils/tellerParser';

import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';
import DiscountSheet from './DiscountSheet';
import UnnumberedCartRow from './UnnumberedCartRow';

import { Theme } from '@theme';
import type { Discount, SectionOffer } from '../../../types/ticketing';

type Props = {
  visible: boolean;
  cartSheetH: number;
  seats: OverviewSeat[];
  offers: SectionOffer[];
  discountOverrides: Record<number, Discount>;
  currencySymbol: string;
  onClose: () => void;
  onRemoveSeat: (seatId: number) => void;
  onDeleteAll: () => void;
  onDiscountChange: (seatId: number, discount: Discount) => void;
  /** Seats of unnumbered sections: listed by section and discount, without row/seat. */
  unnumberedSeatIds?: Set<number>;
};

const CartSheet: React.FC<Props> = ({
  visible,
  cartSheetH,
  seats,
  offers,
  discountOverrides,
  currencySymbol,
  onClose,
  onRemoveSeat,
  onDeleteAll,
  onDiscountChange,
  unnumberedSeatIds,
}) => {
  const t = useT();
  const [discountSeatId, setDiscountSeatId] = useState<number | null>(null);
  const drawerTranslateY = useSharedValue(1000);
  const backdropOpacity = useSharedValue(0);
  const drawerHeightRef = useRef(0);
  const screenHeight = useWindowDimensions().height;
  const insets = useSafeAreaInsets();
  // Drawer is anchored at `bottom: cartSheetH`, so subtract that offset and the top inset
  const maxHeight = screenHeight - cartSheetH - insets.top - 64;

  useEffect(() => {
    if (visible) {
      drawerTranslateY.value = withTiming(0, { duration: 280 });
      backdropOpacity.value = withTiming(1, { duration: 280 });
    } else {
      drawerTranslateY.value = withTiming(Math.max(drawerHeightRef.current + 50, 1000), { duration: 220 });
      backdropOpacity.value = withTiming(0, { duration: 220 });
    }
  }, [visible, drawerTranslateY, backdropOpacity]);

  useEffect(() => {
    if (!visible) return;
    if (discountSeatId != null) {
      drawerTranslateY.value = withTiming(Math.max(drawerHeightRef.current + 50, 1000), { duration: 220 });
    } else {
      drawerTranslateY.value = withTiming(0, { duration: 260 });
    }
  }, [discountSeatId, visible, drawerTranslateY]);

  const onDrawerLayout = (e: { nativeEvent: { layout: { height: number } } }) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) drawerHeightRef.current = h;
  };

  const drawerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drawerTranslateY.value }],
  }));

  const backdropAnimStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onUpdate((e) => {
      if (!visible || e.translationY <= 0) return;
      drawerTranslateY.value = Math.min(e.translationY, drawerHeightRef.current);
    })
    .onEnd((e) => {
      if (!visible) return;
      const shouldClose = e.velocityY > 200 || e.translationY > drawerHeightRef.current * 0.2;
      if (shouldClose) {
        onClose();
      } else {
        drawerTranslateY.value = withTiming(0, { duration: 200 });
      }
    });

  // Group seats by zoneId
  const zoneGroups: Map<number, OverviewSeat[]> = new Map();
  for (const seat of seats) {
    if (!zoneGroups.has(seat.zoneId)) {
      zoneGroups.set(seat.zoneId, []);
    }
    zoneGroups.get(seat.zoneId)!.push(seat);
  }

  return (
    <Animated.View style={styles.sheetWrapper} pointerEvents="box-none">
      <Animated.View
        style={[styles.backdrop, { bottom: cartSheetH }, backdropAnimStyle]}
        pointerEvents={visible ? 'auto' : 'none'}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View
        style={[styles.drawer, { bottom: cartSheetH, maxHeight }, drawerAnimStyle]}
        onLayout={onDrawerLayout}
      >
        <GestureDetector gesture={panGesture}>
          <View style={styles.peekSection}>
            <Spacer spacing={24} />
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>{t('My tickets')}</Text>
              {seats.length > 0 ? (
                <TouchableOpacity onPress={onDeleteAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.deleteAll}>{t('Delete all')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <Spacer spacing={8} />
          </View>
        </GestureDetector>

        {seats.length === 0 ? (
          <View style={styles.emptyState}>
            <Spacer spacing={16} />
            <Text style={styles.emptyText}>{t(`You haven't selected any seats yet.`)}</Text>
            <Spacer spacing={24} />
          </View>
        ) : null}

        <ScrollView
          style={styles.scroll}
          bounces={false}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {[...zoneGroups.entries()].map(([zoneId, zoneSeats], zonePos, zones) => {
            const offer = offers.find((o) => o.zone.id === zoneId);
            const zoneName = offer?.zone.name ?? String(zoneId);
            const colorHex = offer?.zone.colorHex ?? Theme.colors.grey[600];
            const availableDiscounts = offer?.zoneSection.discounts ?? [];
            const hasMultipleDiscounts = availableDiscounts.length > 1;
            const numberedSeats = zoneSeats.filter((s) => !unnumberedSeatIds?.has(s.seatId));
            const unnumberedSeats = zoneSeats.filter((s) => unnumberedSeatIds?.has(s.seatId));
            const isLastZone = zonePos === zones.length - 1;
            // Same as NonNumberedCartSheet: a divider after every row but the cart's very
            // last, and extra space after each zone's last row (but the cart's last).
            const rowEnd = (isZoneLastRow: boolean) =>
              isZoneLastRow && isLastZone ? null : (
                <>
                  <View style={styles.divider}>
                    <Divider color={Theme.colors.grey[600]} />
                  </View>
                  {isZoneLastRow ? <Spacer spacing={16} /> : null}
                </>
              );

            return (
              <View key={zoneId}>
                <Spacer spacing={8} />
                <View style={styles.zoneHeader}>
                  <View style={[styles.zoneBar, { backgroundColor: colorHex }]} />
                  <Spacer spacing={12} horizontal />
                  <Text style={styles.zoneName}>
                    {zoneName}
                    {` (${zoneSeats.length})`}
                  </Text>
                </View>
                {unnumberedSeats.map((seat, index) => {
                  const price = (discountOverrides[seat.seatId] ?? offer?.discount)?.price ?? offer?.price ?? 0;
                  return (
                    <View key={seat.seatId}>
                      <Spacer spacing={16} />
                      <UnnumberedCartRow
                        zoneName={zoneName}
                        title={offer?.zoneSection.name ?? seat.sectionName}
                        price={`${price.toFixed(2)}${currencySymbol}`}
                        onRemove={() => onRemoveSeat(seat.seatId)}
                      />
                      <Spacer spacing={16} />
                      {rowEnd(index === unnumberedSeats.length - 1 && numberedSeats.length === 0)}
                    </View>
                  );
                })}
                {numberedSeats.map((seat, index) => {
                  const effectiveDiscount = discountOverrides[seat.seatId] ?? offer?.discount;
                  const discountName = effectiveDiscount?.name ?? '';
                  const price = effectiveDiscount?.price ?? 0;
                  // Discount and price share the pill: "Regular 35.00€".
                  const pillLabel = [discountName, `${price.toFixed(2)}${currencySymbol}`].filter(Boolean).join(' ');

                  return (
                    <View key={seat.seatId}>
                      <Spacer spacing={16} />
                      <View style={styles.seatRow}>
                        <View style={styles.seatTitleRow}>
                          <Text style={styles.seatLabel}>
                            {seat.sectionName} - {seat.rowLabel}/{seat.seatLabel}
                          </Text>
                          <IconButton
                            name={'x-circle'}
                            size={24}
                            color={Theme.colors.darkBlue[900]}
                            onPress={() => onRemoveSeat(seat.seatId)}
                          />
                        </View>
                        <Spacer spacing={6} />

                        <TouchableOpacity
                          style={[styles.discountContainer, !hasMultipleDiscounts && styles.discountContainerStatic]}
                          onPress={() => setDiscountSeatId(seat.seatId)}
                          activeOpacity={0.7}
                          disabled={!hasMultipleDiscounts}
                        >
                          <Text style={styles.discountName} numberOfLines={1}>
                            {pillLabel}
                          </Text>
                          {hasMultipleDiscounts ? (
                            <>
                              <Spacer spacing={4} horizontal />
                              <MoreIcons name="chevron-right" size={18} color={Theme.colors.darkBlue[900]} />
                            </>
                          ) : null}
                        </TouchableOpacity>

                        <Spacer spacing={16} />
                      </View>
                      {rowEnd(index === numberedSeats.length - 1)}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </Animated.View>

      {(() => {
        const seat = discountSeatId != null ? seats.find((s) => s.seatId === discountSeatId) : null;
        const offer = seat ? offers.find((o) => o.zone.id === seat.zoneId) : null;
        const effectiveDiscount = discountSeatId != null ? discountOverrides[discountSeatId] ?? offer?.discount : null;
        return (
          <DiscountSheet
            visible={discountSeatId != null}
            discounts={offer?.zoneSection.discounts ?? []}
            selectedDiscountId={effectiveDiscount?.id ?? ''}
            currencySymbol={currencySymbol}
            onSelect={(discount) => {
              if (discountSeatId != null) onDiscountChange(discountSeatId, discount);
            }}
            onClose={() => setDiscountSeatId(null)}
          />
        );
      })()}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  sheetWrapper: {
    position: 'absolute',
    top: -2000,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 20,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  drawer: {
    position: 'absolute',
    left: 0,
    right: 0,
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  peekSection: {
    paddingHorizontal: 16,
  },
  divider: {
    paddingHorizontal: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  deleteAll: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.purple[500],
  },
  zoneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  zoneBar: {
    width: 4,
    height: 24,
    borderRadius: 2,
  },
  zoneName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  zoneCount: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.grey[600],
  },
  seatRow: {
    paddingHorizontal: 16,
  },
  seatTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seatLabel: {
    flex: 1,
    marginRight: 12,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  discountContainer: {
    paddingVertical: 8,
    paddingLeft: 16,
    paddingRight: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  // Without the chevron, the pill is padded evenly.
  discountContainerStatic: {
    paddingRight: 16,
  },
  discountName: {
    flexShrink: 1,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  emptyState: {
    paddingHorizontal: 16,
  },
  scroll: {
    flexShrink: 1,
  },
  scrollContent: {
    paddingBottom: 12,
  },
  emptyText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
  },
});

export default CartSheet;
