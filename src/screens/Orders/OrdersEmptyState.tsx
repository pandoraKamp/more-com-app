import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { useT } from '@transifex/react';
import { Image, StyleSheet, Text, View } from 'react-native';

type OrdersEmptyStateProps = {
  selected: string;
};
const OrdersEmptyState = (props: OrdersEmptyStateProps) => {
  const { selected } = props;
  const t = useT();

  return (
    <View style={styles.container}>
      <Image source={require('../../../assets/images/empty-orders.png')} style={styles.image} />
      <Spacer spacing={8} />
      <Text style={styles.title}>{t('There are no {selected} orders at the moment.', { selected: selected })}</Text>
      <Spacer spacing={8} />
      <Text style={styles.subtitle}>{t('Use the search function or browse to place your own orders.')}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flax: 1,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: { width: 64, height: 64 },
  title: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  subtitle: {
    textAlign: 'center',
    fontFamily: Theme.fonts.fontFamily.regular,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.grey[700],
  },
});

export default OrdersEmptyState;
