import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import { type ActionSheetRef } from 'react-native-actions-sheet';

import { getPriceDisplay, getTagKinds } from './reservationProductHelpers';

import Spacer from '@components/Spacer';
import { TagBadge, PriceRow, productPartStyles } from './ReservationProductParts';
import ReservationProductSheet from './ReservationProductSheet';

import { Theme } from '@theme';
import type { StoreProduct } from '../../types/reservation';

export const CARD_WIDTH = 260;

interface ReservationProductCardProps {
  item: StoreProduct;
  currency: string;
}

const ReservationProductCard = ({ item, currency }: ReservationProductCardProps) => {
  const tags = getTagKinds(item);
  const priceDisplay = getPriceDisplay(item.productOptions);
  const ref = useRef<ActionSheetRef>(null);

  return (
    <>
      <Pressable style={styles.card} onPress={() => ref.current?.show()}>
        <View>
          <FastImage
            source={{ uri: `${Config.BASE_URL_HOME}${item.images[0]?.imageUrl}` }}
            style={styles.image}
          />
          {tags.length > 0 && (
            <View style={productPartStyles.tagStack}>
              {tags.map((kind) => (
                <TagBadge key={kind} kind={kind} />
              ))}
            </View>
          )}
        </View>
        <Spacer spacing={8} />
        <Text style={productPartStyles.productName} numberOfLines={1}>
          {item.name}
        </Text>
        <Spacer spacing={4} />
        <PriceRow display={priceDisplay} currency={currency} />
      </Pressable>
      <ReservationProductSheet ref={ref} item={item} currency={currency} />
    </>
  );
};

export default ReservationProductCard;

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
  },
  image: {
    width: CARD_WIDTH,
    height: CARD_WIDTH,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
  },
});
