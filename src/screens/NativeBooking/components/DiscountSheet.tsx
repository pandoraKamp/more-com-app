import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';

import { Theme } from '@theme';
import type { Discount } from '../../../types/ticketing';

type Props = {
  visible: boolean;
  discounts: Discount[];
  selectedDiscountId: string;
  currencySymbol: string;
  onSelect: (discount: Discount) => void;
  onClose: () => void;
};

const DiscountSheet: React.FC<Props> = ({
  visible,
  discounts,
  selectedDiscountId,
  currencySymbol,
  onSelect,
  onClose,
}) => {
  const t = useT();
  const translateY = useSharedValue(500);
  const backdropOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 260 });
      backdropOpacity.value = withTiming(1, { duration: 260 });
    } else {
      translateY.value = withTiming(500, { duration: 220 });
      backdropOpacity.value = withTiming(0, { duration: 220 });
    }
  }, [visible, translateY, backdropOpacity]);

  const drawerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  return (
    <Animated.View style={styles.wrapper} pointerEvents="box-none">
      <Animated.View style={[styles.backdrop, backdropStyle]} pointerEvents={visible ? 'auto' : 'none'}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View style={[styles.drawer, drawerStyle]}>
        <Spacer spacing={20} />
        <Text style={styles.title}>{t('Discount')}</Text>
        <Spacer spacing={16} />
        {discounts.map((discount, i) => {
          const isSelected = discount.id === selectedDiscountId;
          return (
            <View key={discount.id}>
              <TouchableOpacity
                style={[styles.row, isSelected ? styles.selectedRow : null]}
                onPress={() => {
                  onSelect(discount);
                  onClose();
                }}
                activeOpacity={0.7}
              >
                <Text style={styles.discountName} numberOfLines={2}>
                  {discount.name}
                </Text>
                {discount.isSoldOut ? <Text style={styles.soldOut}>{t('Sold out')}</Text> : null}
                <Text style={styles.price}>
                  {discount.price.toFixed(2)}
                  {currencySymbol}
                </Text>
              </TouchableOpacity>
              {i < discounts.length - 1 ? <Divider fullWidth color={Theme.colors.grey[300]} /> : null}
            </View>
          );
        })}
        <Spacer spacing={32} />
      </Animated.View>
    </Animated.View>
  );
};

const TEXT_PRIMARY = Theme.colors.darkBlue[900];

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: -2000,
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 30,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    top: 2000,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  drawer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: Theme.colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 12,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderRadius: 8,
    borderColor: Theme.colors.grey[600],
    marginBottom: 8,
  },
  selectedRow: {
    backgroundColor: Theme.colors.purple[50],
    borderColor: Theme.colors.purple[500],
  },
  discountName: {
    flex: 1,
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_PRIMARY,
    paddingRight: 8,
  },
  soldOut: {
    marginTop: 2,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.grey[600],
  },
  price: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
  },
  checkDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Theme.colors.purple[500],
  },
  emptyDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Theme.colors.grey[600],
  },
});

export default DiscountSheet;
