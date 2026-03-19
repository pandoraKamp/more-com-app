import React from 'react';
import { Image, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useT } from '@transifex/react';
import DashedLine from 'react-native-dashed-line';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import ItemCard from '@components/ItemCard';
import ItemHeader from '@components/ItemHeader';
import { OrderProduct } from '../../types/orderDetails';
import BarcodeDisplay from './BarcodeDisplay';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';

const placeholder = require('../../../assets/images/barcode_placeholder.png');

interface ProductCardProps {
  product: OrderProduct;
  hasBothCanceledAndActive?: boolean;
}

const ProductCard = ({ product, hasBothCanceledAndActive }: ProductCardProps) => {
  const t = useT();
  const screenWidth = useWindowDimensions().width;
  const isCancelled = product.status === ORDER_STATUS.CANCELLED;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment ?? false;
  const isPending =
    product.status === ORDER_STATUS.PENDING || product.status === ORDER_STATUS.IN_PROGRESS || isIrisPending;

  return (
    <ItemCard isCancelled={isCancelled} isPending={isPending}>
      <ItemHeader imageUrl={product.imageUrl}>
        <Text style={styles.productTitle} numberOfLines={3}>
          {product.title}
        </Text>
      </ItemHeader>
      <Spacer spacing={16} />
      <Text style={styles.sectionTitle}>
        {t('Price')} <Text style={styles.productText}>{product.price}</Text>
      </Text>
      {product.deliveryInformation ? (
        <>
          <Spacer spacing={4} />
          <Text style={styles.sectionTitle}>
            {t('Delivery options')} <Text style={styles.productText}>{product.deliveryInformation}</Text>
          </Text>
        </>
      ) : null}
      {hasBothCanceledAndActive && isCancelled ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 8 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={[styles.imageContainer]}>
            <Image source={placeholder} style={styles.image} blurRadius={2} />
          </View>
        </>
      ) : null}
      {!isCancelled ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 8 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <BarcodeDisplay value={product.barcode} />
        </>
      ) : null}
    </ItemCard>
  );
};

const styles = StyleSheet.create({
  productText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  productTitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  sectionTitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.grey[700],
  },
  imageContainer: { alignItems: 'center', minHeight: 83 },
  image: { width: 265, height: 67, opacity: 0.2 },
});

export default ProductCard;
