import React from 'react';
import { useT } from '@transifex/react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getMaxAllowedQty, getMinQty } from '../../helpers/reservationProducts';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { IconButton } from '@components/buttons';

import { Theme } from '@theme';
import { StoreProduct } from '../../types/reservation';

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
    onQuantityChange(productId, optionId, 0);
  };

  return (
    <>
      <Spacer spacing={16} />
      <Divider />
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
                    <Pressable
                      onPress={() => {
                        if (entry.quantity > minQty) {
                          onQuantityChange(product.id, entry.optionId, entry.quantity - 1);
                        }
                      }}
                      style={styles.stepperButton}
                    >
                      <Text style={[styles.stepperText, entry.quantity <= minQty ? styles.disabled : {}]}>-</Text>
                    </Pressable>
                    <View style={styles.stepperValue}>
                      <Text style={styles.stepperText}>{entry.quantity}</Text>
                    </View>
                    <Pressable
                      onPress={() => {
                        if (entry.quantity < maxQty) {
                          onQuantityChange(product.id, entry.optionId, entry.quantity + 1);
                        }
                      }}
                      style={[styles.stepperButton, styles.stepperButtonRight]}
                    >
                      <Text style={[styles.stepperText, entry.quantity >= maxQty ? styles.disabled : {}]}>+</Text>
                    </Pressable>
                  </View>
                  <Spacer spacing={16} horizontal />
                  <IconButton
                    size={32}
                    name={'bin'}
                    color={Theme.colors.darkBlue[900]}
                    onPress={() => handleRemoveProduct(product.id, entry.optionId)}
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
    borderRadius: 6,
  },
  stepperButton: {
    paddingVertical: 8,
    paddingHorizontal: 15,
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
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  stepperValue: {
    flex: 1,
    alignItems: 'center',
  },
  disabled: {
    color: Theme.colors.darkBlue[300],
  },
});

export default ProductSummarySection;
