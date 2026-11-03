import React, { useEffect, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useT } from '@transifex/react';

import Divider from '@components/Divider';
import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import type { SectionOffer } from '../../../types/ticketing';

type Props = {
  visible: boolean;
  cartSheetH: number;
  offers: SectionOffer[];
  quantities: Record<string, number>;
  maxQuantity: number;
  currencySymbol: string;
  onClose: () => void;
  onQuantityChange: (key: string, qty: number) => void;
  onDeleteAll: () => void;
};

const NonNumberedCartSheet: React.FC<Props> = ({
  visible,
  cartSheetH,
  offers,
  quantities,
  currencySymbol,
  onClose,
  onQuantityChange,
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
      if (e.velocityY > 200 || e.translationY > drawerHeightRef.current * 0.2) {
        onClose();
      } else {
        drawerTranslateY.value = withTiming(0, { duration: 200 });
      }
    });

  const activeOffers = offers.filter((o) => (quantities[o.key] ?? 0) > 0);
  const totalQty = Object.values(quantities).reduce((s, v) => s + v, 0);

  // Group active offers by zone
  const byZone = new Map<number, SectionOffer[]>();
  for (const offer of activeOffers) {
    if (!byZone.has(offer.zone.id)) byZone.set(offer.zone.id, []);
    byZone.get(offer.zone.id)!.push(offer);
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
          <View>
            <Spacer spacing={24} />
            <View style={styles.headerRow}>
              <Text style={styles.headerTitle}>{t('My tickets')}</Text>
              {totalQty > 0 ? (
                <TouchableOpacity onPress={onDeleteAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Text style={styles.deleteAll}>{t('Delete all')}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <Spacer spacing={8} />
          </View>
        </GestureDetector>

        {activeOffers.length === 0 ? (
          <View>
            <Spacer spacing={16} />
            <Text style={styles.emptyText}>{t(`You haven't selected any tickets yet.`)}</Text>
            <Spacer spacing={24} />
          </View>
        ) : null}

        <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
          {[...byZone.entries()].map(([zoneId, zoneOffers]) => {
            const zone = zoneOffers[0].zone;
            const zoneQty = zoneOffers.reduce((sum, o) => sum + (quantities[o.key] ?? 0), 0);
            return (
              <View key={zoneId}>
                <Spacer spacing={8} />
                <View style={styles.zoneHeader}>
                  <View style={[styles.zoneBar, { backgroundColor: zone.colorHex }]} />
                  <Spacer spacing={12} horizontal />
                  <Text style={styles.zoneName}>
                    {zone.name} ({zoneQty})
                  </Text>
                </View>
                {zoneOffers.map((offer, index) => (
                  <View key={offer.key}>
                    <Spacer spacing={16} />
                    <View style={styles.offerRow}>
                      <View style={styles.offerLeft}>
                        <Text style={styles.offerName}>{offer.zoneSection.name}</Text>
                        <Spacer spacing={4} />
                        <Text style={styles.offerPrice}>
                          {offer.price.toFixed(2)}
                          {currencySymbol}
                        </Text>
                      </View>
                      <View style={styles.offerRight}>
                        <IconButton
                          name="x-circle"
                          size={24}
                          color={Theme.colors.darkBlue[900]}
                          onPress={() => onQuantityChange(offer.key, 0)}
                        />
                      </View>
                    </View>
                    {index <= zoneOffers.length - 1 ? (
                      <>
                        <Spacer spacing={16} />
                        <Divider color={Theme.colors.grey[600]} />
                        <Spacer spacing={16} />
                      </>
                    ) : null}
                  </View>
                ))}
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
    paddingHorizontal: 16,
    position: 'absolute',
    left: 0,
    right: 0,
    maxHeight: '80%',
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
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
  },
  zoneBar: { width: 4, height: 24, borderRadius: 2 },
  zoneName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  offerLeft: { flex: 1, marginRight: 12 },
  offerName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  offerPrice: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  offerRight: { flexDirection: 'row', alignItems: 'center' },
  emptyText: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[300],
  },
});

export default NonNumberedCartSheet;
