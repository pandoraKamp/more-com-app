import React from 'react';
import { forwardRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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

const ReservationProductSheet = forwardRef<ActionSheetRef, ReservationProductSheetProps>(({ item, currency }, ref) => {
  const t = useT();
  const imageSize = useWindowDimensions().width - 32;
  const tags = getTagKinds(item);
  const priceDisplay = getPriceDisplay(item.productOptions);
  const productOptions = item?.productOptions;
  const totalStock = productOptions.reduce((sum, o) => sum + o.quantity, 0);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const handlePressAdd = () => {
    if (productOptions?.length > 1) setOptionsVisible(true);
  };

  const handlePressOption = () => {
    setOptionsVisible(false);
  };

  const handleDismiss = () => {
    setOptionsVisible(false);
  };

  return (
    <ActionSheet ref={ref}>
      <Pressable style={styles.container} onPress={handleDismiss}>
        <Text style={styles.title}>{t('Select product')}</Text>
        <Spacer spacing={24} />
        <View>
          <FastImage
            source={{ uri: `${Config.BASE_URL_HOME_API}${item.images[0]?.imageUrl}` }}
            style={{ width: imageSize, height: imageSize, borderRadius: 8 }}
          />
          {tags.length > 0 ? (
            <View style={productPartStyles.tagStack}>
              <TagBadge key={tags[0]} kind={tags[0]} />
            </View>
          ) : null}
        </View>
        <Spacer spacing={16} />
        <Text style={productPartStyles.productName} numberOfLines={1}>
          {item.name}
        </Text>
        <Spacer spacing={4} />
        <PriceRow display={priceDisplay} currency={currency} />
        <Spacer spacing={24} />
        <SecondaryButton label={t('Add')} onPress={handlePressAdd} outline isDisabled={totalStock === 0} />
        {optionsVisible ? (
          <ScrollView style={styles.productOptions}>
            {productOptions?.map((option, index) => (
              <React.Fragment key={option.id}>
                <Pressable
                  key={option.id}
                  style={({ pressed }) => [styles.optionContainer, pressed ? styles.pressedContainer : {}]}
                  onPress={handlePressOption}
                >
                  <Text style={[styles.optionLabel, { flexShrink: 1 }]} numberOfLines={1}>
                    {option.name}
                  </Text>
                  <Text style={styles.optionLabel}>{` - ${option.price}${currency}`}</Text>
                </Pressable>
                {index < productOptions.length - 1 ? <Spacer spacing={4} /> : null}
              </React.Fragment>
            ))}
          </ScrollView>
        ) : null}
      </Pressable>
    </ActionSheet>
  );
});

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
  productOptions: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 0,
    backgroundColor: Theme.colors.white,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    maxHeight: 312
  },
  optionContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 4,
  },
  pressedContainer: {
    backgroundColor: Theme.colors.purple[50],
  },
  optionLabel: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
    lineHeight: 16,
  },
});
