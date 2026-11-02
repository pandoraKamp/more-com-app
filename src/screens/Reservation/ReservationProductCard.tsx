import { useRef, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import type { BottomSheetRef } from '@components/BottomSheet';

import { useReservationStore } from '@store';
import { getPriceDisplay, getTagKinds } from './reservationProductHelpers';
import { getMaxAllowedQty, getMinQty, getScopedMaxQty, getScopedQty } from '../../helpers/reservationProducts';

import Spacer from '@components/Spacer';
import { TagBadge, PriceRow, productPartStyles } from './ReservationProductParts';
import ReservationProductSheet from './ReservationProductSheet';

import { Theme } from '@theme';
import type { StoreProduct } from '../../types/reservation';

export const CARD_WIDTH = 260;

interface ReservationProductCardProps {
  item: StoreProduct;
  currency: string;
  ticketId?: string;
}

const ReservationProductCard = ({ item, currency, ticketId }: ReservationProductCardProps) => {
  const tags = getTagKinds(item);
  const priceDisplay = getPriceDisplay(item.productOptions);
  const ref = useRef<BottomSheetRef>(null);
  const productOptions = item?.productOptions;
  const totalStock = productOptions.reduce((sum, o) => sum + o.quantity, 0);
  const tickets = useReservationStore((s) => s.reservationData?.tickets);
  const orderedTicketIds = useMemo(() => (tickets ?? []).map((t) => String(t.id)), [tickets]);

  let isButtonDisabled: boolean;
  if (ticketId) {
    // Per-ticket: disabled when no option can accept a legal quantity (spec §4 availability gate)
    // Condition: getScopedMaxQty >= max(getMinQty, scopedQty + 1)
    isButtonDisabled =
      totalStock <= 0 ||
      productOptions.every((option) => {
        const scopedMax = getScopedMaxQty(item, option, ticketId, orderedTicketIds);
        const scopedQty = getScopedQty(item, option.id, ticketId);
        return scopedMax < Math.max(getMinQty(option), scopedQty + 1);
      });
  } else {
    isButtonDisabled =
      totalStock <= 0 ||
      (productOptions?.length === 1 && item?.optionQuantities?.[0]?.quantity === getMaxAllowedQty(productOptions[0]));
  }

  return (
    <>
      <Pressable style={styles.card} onPress={() => ref.current?.show()} disabled={isButtonDisabled}>
        <View>
          <FastImage source={{ uri: `${Config.BASE_URL_HOME_API}${item.images[0]?.imageUrl}` }} style={styles.image} />
          {tags.length > 0 ? (
            <View style={productPartStyles.tagStack}>
              <TagBadge key={tags[0]} kind={tags[0]} />
            </View>
          ) : null}
        </View>
        <Spacer spacing={8} />
        <Text style={productPartStyles.productName} numberOfLines={1}>
          {item.name}
        </Text>
        <Spacer spacing={4} />
        <PriceRow display={priceDisplay} currency={currency} />
      </Pressable>
      <ReservationProductSheet ref={ref} item={item} currency={currency} ticketId={ticketId} />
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
