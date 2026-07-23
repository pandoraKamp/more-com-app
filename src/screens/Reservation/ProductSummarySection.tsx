import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';
import Haptics from '@mhpdev/react-native-haptics';

import { getMaxAllowedQty, getMinQty } from '../../helpers/reservationProducts';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import LottieIconButton from './LottieIconButton';

import { Theme } from '@theme';
import { StoreProduct } from '../../types/reservation';

const minusActive = require('../../../assets/animations/Minus_animation.json');
const minusDisabled = require('../../../assets/animations/Minus_disabled.json');
const plusActive = require('../../../assets/animations/Plus animation.json');
const plusDisabled = require('../../../assets/animations/Plus_disabled.json');
const binAnimation = require('../../../assets/animations/Bin.json');

type ProductSummarySectionProps = {
  products: StoreProduct[];
  currency: string | undefined;
  onQuantityChange: (productId: number, optionId: number, quantity: number) => void;
};

const ProductSummarySection = ({ products, currency, onQuantityChange }: ProductSummarySectionProps) => {
  const t = useT();

  const totalProducts = products.reduce((total, product) => {
    const productTotal = product.optionQuantities.reduce((optionTotal, entry) => optionTotal + entry.quantity, 0);
    return total + productTotal;
  }, 0);

  const handleRemoveProduct = (productId: number, optionId: number) => {
    Haptics.impact('heavy');
    onQuantityChange(productId, optionId, 0);
  };

  const handlePressDecrease = (productId: number, optionId: number, quantity: number) => () => {
    Haptics.impact('heavy');
    onQuantityChange(productId, optionId, quantity - 1);
  };

  const handlePressIncrease = (productId: number, optionId: number, quantity: number) => () => {
    Haptics.impact('heavy');
    onQuantityChange(productId, optionId, quantity + 1);
  };

  return (
    <>
      <Spacer spacing={16} />
      <Divider color={Theme.colors.grey[600]} />
      <Spacer spacing={16} />
      <Text style={styles.sectionLabel}>{`${t('Products')} (${totalProducts})`}</Text>
      <Spacer spacing={4} />
      {products.map((product, index) => (
        <React.Fragment key={product.id}>
          {product.optionQuantities.map((entry, entryIndex) => {
            const productOption = product.productOptions.find((o) => o.id === entry.optionId);
            const minQty = getMinQty(productOption);
            const maxQty = getMaxAllowedQty(productOption);
            const price = productOption?.discountedPrice ?? productOption?.price ?? 0;
            const showOptionLabel = product.productOptions.length > 1;

            if (entry?.quantity === 0) return null;

            return (
              <React.Fragment key={entry.optionId}>
                <View style={styles.row}>
                  <Text style={[styles.productName, { width: '80%' }]} numberOfLines={1}>
                    {product.name}
                  </Text>
                  {!showOptionLabel ? (
                    <Text style={styles.productName}>
                      {(entry.quantity * price).toFixed(2)} {currency}
                    </Text>
                  ) : null}
                </View>
                <Spacer spacing={8} />
                {showOptionLabel ? (
                  <View style={styles.row}>
                    <Text style={styles.productName}>{productOption?.name}</Text>
                    <Text style={styles.productName}>
                      {(entry.quantity * price).toFixed(2)} {currency}
                    </Text>
                  </View>
                ) : null}
                <Spacer spacing={8} />
                <View style={styles.simpleRow}>
                  <View style={styles.stepper}>
                    <LottieIconButton
                      source={entry.quantity <= minQty ? minusDisabled : minusActive}
                      onPress={handlePressDecrease(product.id, entry.optionId, entry.quantity)}
                      disabled={entry.quantity <= minQty}
                      size={40}
                      style={styles.stepperButton}
                    />
                    <View style={styles.stepperValue}>
                      <Text style={styles.stepperText}>{entry.quantity}</Text>
                    </View>
                    <LottieIconButton
                      source={entry.quantity >= maxQty ? plusDisabled : plusActive}
                      onPress={handlePressIncrease(product.id, entry.optionId, entry.quantity)}
                      disabled={entry.quantity >= maxQty}
                      size={40}
                      style={({ pressed }) => [
                        styles.stepperButton,
                        styles.stepperButtonRight,
                        pressed && { backgroundColor: Theme.colors.grey[600] },
                      ]}
                    />
                  </View>
                  <Spacer spacing={16} horizontal />
                  <LottieIconButton
                    source={binAnimation}
                    onPress={() => handleRemoveProduct(product.id, entry.optionId)}
                    size={32}
                    triggerOnFinish
                  />
                </View>
                {entryIndex < product.optionQuantities.length - 1 && <Spacer spacing={12} />}
                {index < products.length - 1 && <Spacer spacing={12} />}
              </React.Fragment>
            );
          })}
        </React.Fragment>
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  productName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 120,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    borderRadius: 10,
    overflow: 'hidden',
  },
  stepperButton: {
    width: 40,
    height: 40,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRightWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
  stepperButtonRight: {
    borderRightWidth: 0,
    borderLeftWidth: 1,
  },
  stepperText: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  stepperValue: {
    flex: 1,
    alignItems: 'center',
  },
});

export default ProductSummarySection;
