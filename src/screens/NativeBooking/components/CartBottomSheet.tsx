import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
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
};

const PURPLE = Theme.colors.purple[500];
const TEXT_PRIMARY = Theme.colors.darkBlue[900];
const TEXT_MUTED = Theme.colors.grey[600];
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
}) => {
  const t = useT();

  return (
    <View style={[styles.footer, { paddingBottom: 16 + insetBottom, minHeight: 78 + insetBottom }]}>
      <TouchableOpacity style={styles.summary} onPress={onPress} activeOpacity={onPress ? 0.7 : 1} disabled={!onPress}>
        <View style={styles.cartIcon}>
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
      <View>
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
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.white,
  },
});

export default CartBottomSheet;
