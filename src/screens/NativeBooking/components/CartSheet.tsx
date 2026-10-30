import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useT } from '@transifex/react';

import type { OverviewSeat } from '../../../utils/tellerParser';

import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';

type Props = {
  visible: boolean;
  cartSheetH: number;
  seats: OverviewSeat[];
  offers: SectionOffer[];
  currencySymbol: string;
  onClose: () => void;
  onRemoveSeat: (seatId: number) => void;
  onDeleteAll: () => void;
};

const CartSheet: React.FC<Props> = ({
  visible,
  cartSheetH,
  seats,
  offers,
  currencySymbol,
  onClose,
  onRemoveSeat,
  onDeleteAll,
}) => {
  const t = useT();
  const drawerTranslateY = useSharedValue(1000);
  const backdropOpacity = useSharedValue(0);
  const drawerHeightRef = useRef(0);

  useEffect(() => {
    if (visible) {
      drawerTranslateY.value = withTiming(0, { duration: 280 });
      backdropOpacity.value = withTiming(1, { duration: 280 });
    } else {
      drawerTranslateY.value = withTiming(Math.max(drawerHeightRef.current + 50, 1000), { duration: 220 });
      backdropOpacity.value = withTiming(0, { duration: 220 });
    }
  }, [visible, drawerTranslateY, backdropOpacity]);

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
      <Animated.View style={[styles.drawer, { bottom: cartSheetH }, drawerAnimStyle]} onLayout={onDrawerLayout}>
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
            <Spacer spacing={16}/>
            <Text style={styles.emptyText}>{t(`You haven't selected any seats yet.`)}</Text>
            <Spacer spacing={24}/>
          </View>
        ) : null}

        <ScrollView bounces={false} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {[...zoneGroups.entries()].map(([zoneId, zoneSeats]) => {
            const offer = offers.find((o) => o.zone.id === zoneId);
            const zoneName = offer?.zone.name ?? String(zoneId);
            const colorHex = offer?.zone.colorHex ?? Theme.colors.grey[600];

            return (
              <View key={zoneId}>
                {/* Zone header */}
                <Spacer spacing={8} />
                <View style={styles.zoneHeader}>
                  <View style={[styles.zoneBar, { backgroundColor: colorHex }]} />
                  <Spacer spacing={12} horizontal />
                  <Text style={styles.zoneName}>
                    {zoneName}
                    {` (${zoneSeats.length})`}
                  </Text>
                </View>
                {/* Seats */}
                {zoneSeats.map((seat, index) => {
                  const seatOffer = offer;
                  const discountName = seatOffer?.discount.name ?? '';
                  const price = seatOffer?.discount.price ?? 0;
                  const availableDiscounts = seatOffer?.zoneSection.discounts ?? [];
                  const hasMultipleDiscounts = availableDiscounts.length > 1;

                  return (
                    <View key={seat.seatId}>
                      <Spacer spacing={16} />
                      <View style={styles.seatRow}>
                        <View style={styles.seatLeft}>
                          <Text style={styles.seatLabel}>
                            {seat.sectionName} - {seat.rowLabel}/{seat.seatLabel}
                          </Text>
                          <Spacer spacing={6} />
                          <TouchableOpacity style={styles.discountContainer}>
                            {discountName ? <Text style={styles.discountName}>{discountName}</Text> : null}
                            {hasMultipleDiscounts ? (
                              <>
                                <Spacer spacing={4} horizontal />
                                <TouchableOpacity
                                  onPress={() => console.log('discount press', seat.seatId)}
                                  hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
                                >
                                  <MoreIcons name="chevron-right" size={18} color={Theme.colors.darkBlue[900]} />
                                </TouchableOpacity>
                              </>
                            ) : null}
                          </TouchableOpacity>
                          <Spacer spacing={16} />
                        </View>
                        <IconButton
                          name={'x-circle'}
                          size={24}
                          color={Theme.colors.darkBlue[900]}
                          onPress={() => onRemoveSeat(seat.seatId)}
                        />
                      </View>
                      {index < zoneSeats.length - 1 ? <Divider fullWidth color={Theme.colors.grey[600]} /> : null}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </ScrollView>
      </Animated.View>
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
    maxHeight: '80%',
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  peekSection: {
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  seatLeft: {
    marginRight: 12,
  },
  seatLabel: {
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
  },
  discountName: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  seatRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seatPrice: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  emptyState: {
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 16,
  },
  emptyText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
  },
});

export default CartSheet;
