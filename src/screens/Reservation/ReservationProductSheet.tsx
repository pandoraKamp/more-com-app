import React from 'react';
import { forwardRef, useState, useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import ActionSheet, { type ActionSheetRef } from 'react-native-actions-sheet';

import { useReservationStore } from '@store';
import { getPriceDisplay, getTagKinds } from './reservationProductHelpers';

import Spacer from '@components/Spacer';
import SecondaryButton from '@components/buttons/SecondaryButton';
import { TagBadge, PriceRow, productPartStyles } from './ReservationProductParts';
import { MoreIcons } from '@components/icons';
import ReservationImageView from './ReservationImageView';
import ReservationAgeVerificationSheet from './ReservationAgeVerificationSheet';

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
  const [addedToCart, setAddedToCart] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const isExpired = useReservationStore((state) => state.isExpired);
  const isAgeVerified = useReservationStore((state) => state.isAgeVerified);
  const setIsAgeVerified = useReservationStore((state) => state.setIsAgeVerified);
  const setOptionQuantity = useReservationStore((state) => state.setOptionQuantity);
  const [showAgeVerification, setShowAgeVerification] = useState(false);

  useEffect(() => {
    if (isExpired) {
      ref?.current?.hide();
    }
  }, [isExpired]);

  const handleAddToCart = (optionId: number) => {
    setOptionQuantity(item.id, optionId, 1);
    setAddedToCart(true);
    setTimeout(() => ref?.current?.hide(), 1000);
  };

  const proceedWithAdd = () => {
    if (productOptions?.length > 1) {
      setOptionsVisible(true);
      return;
    }
    handleAddToCart(productOptions[0].id);
  };

  const handlePressAdd = () => {
    if (item.isAgeRestricted && !isAgeVerified) {
      setShowAgeVerification(true);
      return;
    }
    proceedWithAdd();
  };

  const handleAgeConfirmed = () => {
    setIsAgeVerified(true);
    setShowAgeVerification(false);
    proceedWithAdd();
  };

  const handleAgeDeclined = () => {
    setShowAgeVerification(false);
  };

  const handlePressOption = (optionId: number) => {
    setOptionsVisible(false);
    handleAddToCart(optionId);
  };

  const handleDismiss = () => {
    setOptionsVisible(false);
  };

  return (
    <ActionSheet
      ref={ref}
      gestureEnabled={!showAgeVerification}
      indicatorStyle={styles.indicator}
      onOpen={() => {
        setAddedToCart(false);
        setOptionsVisible(false);
        setShowAgeVerification(false);
      }}
    >
      {showAgeVerification ? (
        <ReservationAgeVerificationSheet
          onConfirm={handleAgeConfirmed}
          onDecline={handleAgeDeclined}
        />
      ) : (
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
            <Pressable style={styles.enlargeIcon} onPress={() => setShowImage(true)}>
              <MoreIcons name={'enlarge'} size={24} />
            </Pressable>
          </View>
          <Spacer spacing={16} />
          <Text style={productPartStyles.productName} numberOfLines={1}>
            {item.name}
          </Text>
          <Spacer spacing={4} />
          <PriceRow display={priceDisplay} currency={currency} />
          <Spacer spacing={24} />
          <SecondaryButton
            label={addedToCart ? t('Added') : t('Add')}
            onPress={handlePressAdd}
            outline
            isDisabled={addedToCart || totalStock === 0}
            icon={addedToCart ? 'success' : ''}
          />
          {optionsVisible ? (
            <ScrollView style={styles.productOptions}>
              {productOptions?.map((option, index) => (
                <React.Fragment key={option.id}>
                  <Pressable
                    style={({ pressed }) => [styles.optionContainer, pressed ? styles.pressedContainer : {}]}
                    onPress={() => handlePressOption(option.id)}
                  >
                    <Text
                      style={[styles.optionLabel, option?.quantity === 0 ? styles.soldOutLabel : {}, { flexShrink: 1 }]}
                      numberOfLines={1}
                    >
                      {option.name}
                    </Text>
                    <Text
                      style={[styles.optionLabel, option?.quantity === 0 ? styles.soldOutLabel : {}]}
                    >{` - ${option.discountedPrice}${currency}`}</Text>
                  </Pressable>
                  {index < productOptions.length - 1 ? <Spacer spacing={4} /> : null}
                </React.Fragment>
              ))}
            </ScrollView>
          ) : null}
        </Pressable>
      )}
      {showImage ? <ReservationImageView item={item} onClose={() => setShowImage(false)} /> : null}
    </ActionSheet>
  );
});

export default ReservationProductSheet;

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    paddingTop: 16,
    paddingHorizontal: 16,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  indicator: { height: 0 },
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
    maxHeight: 312,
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
  soldOutLabel: {
    color: Theme.colors.darkBlue[200],
  },
  enlargeIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: Theme.colors.white,
    borderRadius: 18,
    height: 32,
    width: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
