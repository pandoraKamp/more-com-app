import React, { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Theme } from '@theme';
import { PrimaryButton } from '@components/buttons';
import { useT } from '@transifex/react';
import { MoreIcons } from '@components/icons';

type Props = {
  totalQty: number;
  totalPrice: number;
  currencySymbol: string;
  onSubmit: () => void;
  reserving: boolean;
  disabled: boolean;
  insetBottom: number;
  onPress?: () => void;
  /** 0 → 1 plays the lilac pulse around the bag (driven on the UI thread, see useFlyToBag). */
  pulse?: SharedValue<number>;
  /** Reports the bag icon's centre in window coordinates, so seats can fly to it. */
  onBagLayout?: (centre: { x: number; y: number }) => void;
  /** Shows a red "!" next to Continue (e.g. a seat is left empty); tapping it calls onWarningPress. */
  warning?: boolean;
  onWarningPress?: () => void;
};

const PURPLE = Theme.colors.purple[500];
const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_SECONDARY = Theme.colors.grey[800];
const BORDER = Theme.colors.grey[700];

const CartBottomSheet: React.FC<Props> = ({
  totalQty,
  totalPrice,
  currencySymbol,
  onSubmit,
  reserving,
  disabled,
  insetBottom,
  onPress,
  pulse,
  onBagLayout,
  warning = false,
  onWarningPress,
}) => {
  const t = useT();

  // Lilac circle behind the bag: appears, expands around it, then fades out.
  const idlePulse = useSharedValue(0);
  const pulseValue = pulse ?? idlePulse;
  const pulseStyle = useAnimatedStyle(() => ({
    opacity: interpolate(pulseValue.value, [0, 0.15, 0.6, 1], [0, 1, 1, 0]),
    transform: [{ scale: interpolate(pulseValue.value, [0, 1], [0.6, 1.9]) }],
  }));

  const bagRef = useRef<View>(null);
  const measureBag = () => {
    if (!onBagLayout) return;
    bagRef.current?.measureInWindow((x, y, w, h) => onBagLayout({ x: x + w / 2, y: y + h / 2 }));
  };

  return (
    <View style={[styles.footer, { paddingBottom: 16 + insetBottom, minHeight: 58 + insetBottom }]}>
      <TouchableOpacity style={styles.summary} onPress={onPress} activeOpacity={onPress ? 0.7 : 1} disabled={!onPress}>
        <View ref={bagRef} collapsable={false} onLayout={measureBag} style={styles.cartIcon}>
          <Animated.View
            pointerEvents="none"
            style={[styles.pulse, pulseStyle]}
          />
          <MoreIcons name={'bag'} size={20} color={totalQty > 0 ? PURPLE : TEXT_SECONDARY} />
          {totalQty > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{totalQty}</Text>
            </View>
          ) : null}
        </View>
        <View>
          <Text style={styles.priceLabel}>{t('Total')}</Text>
          <Text style={styles.price}>
            {totalPrice ? totalPrice.toFixed(2) : '0.00'}
            {currencySymbol}
          </Text>
        </View>
      </TouchableOpacity>
      <View style={styles.actions}>
        {warning ? (
          <TouchableOpacity
            style={styles.warning}
            onPress={onWarningPress}
            disabled={!onWarningPress}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('Seat left empty')}
          >
            <Text style={styles.warningText}>!</Text>
          </TouchableOpacity>
        ) : null}
        <PrimaryButton
          primaryLabel={t('Continue')}
          onPress={onSubmit}
          isDisabled={disabled}
          isLoading={reserving}
          fitContent
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: BORDER,
    backgroundColor: Theme.colors.white,
  },
  cartIcon: {
    height: 32,
    width: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Same size as the icon circle, behind it; scaled up to expand around the bag.
  pulse: {
    position: 'absolute',
    top: -1,
    left: -1,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.purple[50],
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  warning: {
    height: 24,
    width: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Theme.colors.red[500],
    backgroundColor: Theme.colors.red[50],
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningText: {
    color: Theme.colors.red[500],
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  summary: { flex: 1, marginRight: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  price: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: TEXT_PRIMARY,
    marginTop: 2,
  },
  priceLabel: {
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: TEXT_PRIMARY,
    marginTop: 2,
  },
  badge: {
    height: 12,
    width: 12,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PURPLE,
    position: 'absolute',
    top: 0,
    right: 0,
  },
  badgeText: {
    fontSize: Theme.fonts.fontSize.badge,
    includeFontPadding: false,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.white,
  },
});

export default CartBottomSheet;
