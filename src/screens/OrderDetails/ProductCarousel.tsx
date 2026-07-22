import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import ItemCarousel from '@components/ItemCarousel';
import { MoreIcons } from '@components/icons';

import { OrderProduct } from '../../types/orderDetails';
import ProductCard from './ProductCard';
import CarouselSkeleton from './CarouselSkeleton';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';

const ProductTitle = ({ totalProducts, currentProduct }: { totalProducts: number; currentProduct: number }) => {
  const t = useT();
  const cancelledProductsCount = useOrdersStore()?.orderDetails?.cancelledProductsCount || 0;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const hasCancelledProducts = !isCancelled && cancelledProductsCount > 0;

  return (
    <View style={[styles.simpleRow, { paddingHorizontal: 16 }]}>
      <MoreIcons name={'product1'} size={24} color={Theme.colors.darkBlue[900]} />
      <Spacer spacing={4} horizontal />
      <Text style={styles.productText}>
        {t('Products')} ({currentProduct}/{totalProducts})
      </Text>
      {hasCancelledProducts ? (
        <View style={styles.cancelledContainer}>
          <Text style={styles.cancelledText}>
            {cancelledProductsCount === 1
              ? `${cancelledProductsCount} ${t('cancelled product')}`
              : `${cancelledProductsCount} ${t('cancelled products')}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const ProductCarousel = ({ products, isLoading }: { products: OrderProduct[]; isLoading: boolean }) => {
  const [currentProduct, setCurrentProduct] = React.useState(1);

  if (isLoading) {
    return (
      <>
        <Spacer spacing={24} />
        <CarouselSkeleton />
      </>
    );
  }

  if (!products || products.length === 0) {
    return null;
  }

  const hasBothCanceledAndActive =
    products.some((p) => p.status === ORDER_STATUS.CANCELLED) &&
    products.some((p) => p.status === ORDER_STATUS.COMPLETED);

  const renderProduct = (product: OrderProduct) => (
    <ProductCard product={product} hasBothCanceledAndActive={hasBothCanceledAndActive} />
  );

  const keyExtractor = (item: OrderProduct, index: number) => `product-${index}-${item.barcode}`;

  const HeaderComponent = (
    <>
      <Spacer spacing={24} />
      <ProductTitle totalProducts={products.length} currentProduct={currentProduct} />
    </>
  );

  return (
    <ItemCarousel
      data={products}
      renderItem={renderProduct}
      keyExtractor={keyExtractor}
      HeaderComponent={HeaderComponent}
      showDots={products.length > 1}
      onIndexChange={(index) => setCurrentProduct(index + 1)}
    />
  );
};

const styles = StyleSheet.create({
  productText: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelledContainer: {
    backgroundColor: Theme.colors.red[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  cancelledText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.white,
  },
});

export default ProductCarousel;
