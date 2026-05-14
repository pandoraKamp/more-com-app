import { forwardRef } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import ActionSheet, { type ActionSheetRef } from 'react-native-actions-sheet';

import { getPriceDisplay, getTagKinds } from './reservationProductHelpers';

import Spacer from '@components/Spacer';
import SecondaryButton from '@components/buttons/SecondaryButton';
import { TagBadge, PriceRow, productPartStyles } from './ReservationProductParts';

import { Theme } from '@theme';
import type { StoreProduct } from '../../types/reservation';

interface ReservationProductSheetProps {
  item: StoreProduct;
  currency: string;
}

const ReservationProductSheet = forwardRef<ActionSheetRef, ReservationProductSheetProps>(
  ({ item, currency }, ref) => {
    const t = useT();
    const imageSize = useWindowDimensions().width - 32;
    const tags = getTagKinds(item);
    const priceDisplay = getPriceDisplay(item.productOptions);

    return (
      <ActionSheet ref={ref}>
        <View style={styles.container}>
          <Text style={styles.title}>{t('Select product')}</Text>
          <Spacer spacing={24} />
          <View>
            <FastImage
              source={{ uri: `${Config.BASE_URL_HOME}${item.images[0]?.imageUrl}` }}
              style={{ width: imageSize, height: imageSize, borderRadius: 8 }}
            />
            {tags.length > 0 && (
              <View style={productPartStyles.tagStack}>
                {tags.map((kind) => (
                  <TagBadge key={kind} kind={kind} />
                ))}
              </View>
            )}
          </View>
          <Spacer spacing={16} />
          <Text style={productPartStyles.productName} numberOfLines={1}>
            {item.name}
          </Text>
          <Spacer spacing={4} />
          <PriceRow display={priceDisplay} currency={currency} />
          <Spacer spacing={24} />
          <SecondaryButton label={t('Add')} onPress={() => {}} outline />
        </View>
      </ActionSheet>
    );
  },
);

export default ReservationProductSheet;

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    paddingTop: 24,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
});
