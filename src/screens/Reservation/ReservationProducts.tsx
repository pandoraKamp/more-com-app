import { useT } from '@transifex/react';
import { useRef } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { useReservationStore } from '@store';

import Spacer from '@components/Spacer';
import ReservationProductCard, { CARD_WIDTH } from './ReservationProductCard';

import { Theme } from '@theme';

const ReservationProducts = () => {
  const t = useT();
  const products = useReservationStore((s) => s.products);
  const currency = useReservationStore((s) => s.currency);
  const flatListRef = useRef<FlatList>(null);

  if (products.length === 0) return null;

  return (
    <View>
      <Spacer spacing={24} />
      <View style={styles.header}>
        <Text style={styles.title}>{t('Products')}</Text>
        <Spacer spacing={2} />
        <Text style={styles.subtitle}>{t('Upgrade your experience with exclusive products.')}</Text>
      </View>
      <Spacer spacing={16} />
      <FlatList
        ref={flatListRef}
        data={products}
        renderItem={({ item }) => <ReservationProductCard item={item} currency={currency} />}
        keyExtractor={(product) => product.id.toString()}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={CARD_WIDTH + 16}
        snapToAlignment="start"
        ListHeaderComponent={<Spacer spacing={16} horizontal />}
        ListFooterComponent={<Spacer spacing={16} horizontal />}
        ItemSeparatorComponent={() => <Spacer spacing={16} horizontal />}
        bounces={products.length > 1}
      />
    </View>
  );
};

export default ReservationProducts;

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
});
