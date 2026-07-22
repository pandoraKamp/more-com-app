import { useT } from '@transifex/react';
import { StyleSheet, Text } from 'react-native';

import Spacer from '@components/Spacer';

import { OrderProduct } from '../../types/orderDetails';
import { Theme } from '@theme';

const ProductDetails = ({ product }: { product: OrderProduct }) => {
  const t = useT();
  return (
    <>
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
    </>
  );
};

const styles = StyleSheet.create({
  productText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  sectionTitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.grey[700],
  },
});

export default ProductDetails;
