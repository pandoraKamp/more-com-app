import React, { forwardRef, useCallback, useImperativeHandle, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ScrollView } from 'react-native-gesture-handler';
import { useT } from '@transifex/react';
import Config from 'react-native-config';
import FastImage from 'react-native-fast-image';
import { BottomSheetModal, BottomSheetView, BottomSheetBackdrop, BottomSheetBackdropProps } from '@gorhom/bottom-sheet';
import type { BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import { useReservationStore } from '@store';
import { getPriceDisplay, getTagKinds } from './reservationProductHelpers.ts';
import { getMaxAllowedQty, getMinQty } from '../../helpers/reservationProducts';

import Spacer from '@components/Spacer';
import SecondaryButton from '@components/buttons/SecondaryButton';
import { TagBadge, PriceRow, productPartStyles } from './ReservationProductParts';
import ReservationImageView from './ReservationImageView';
import ReservationAgeVerificationSheet from './ReservationAgeVerificationSheet';
import LottieIconButton from './LottieIconButton';
import { BottomSheetRef } from '@components/BottomSheet';

import { Theme } from '@theme';
import type { ProductOption, StoreProduct } from '../../types/reservation';

const expandAnimation = require('../../../assets/animations/Expand.json');

interface ReservationProductSheetProps {
  item: StoreProduct;
  currency: string;
  ticketId?: string;
}

const ReservationProductSheet = forwardRef<BottomSheetRef, ReservationProductSheetProps>(({ item, currency, ticketId }, ref) => {
  const t = useT();
  const imageSize = useWindowDimensions().width - 32;
  const tags = getTagKinds(item);
  const priceDisplay = getPriceDisplay(item.productOptions);
  const productOptions = item?.productOptions;
  const totalStock = productOptions.reduce((sum, o) => sum + o.quantity, 0);
  const [optionsVisible, setOptionsVisible] = useState(false);
  const [optionsScrollable, setOptionsScrollable] = useState(false);
  const [addedToCart, setAddedToCart] = useState(false);
  const [showImage, setShowImage] = useState(false);
  const [expandEnabled, setExpandEnabled] = useState(false);
  const [showAgeVerification, setShowAgeVerification] = useState(false);
  const isExpired = useReservationStore((state) => state.isExpired);
  const isAgeVerified = useReservationStore((state) =>
    ticketId ? (state.ticketAgeVerified[ticketId] ?? false) : state.isAgeVerified,
  );
  const setIsAgeVerified = useReservationStore((state) => state.setIsAgeVerified);
  const setTicketAgeVerified = useReservationStore((state) => state.setTicketAgeVerified);
  const setOptionQuantity = useReservationStore((state) => state.setOptionQuantity);
  const setTicketOptionQuantity = useReservationStore((state) => state.setTicketOptionQuantity);

  const modalRef = useRef<BottomSheetModalMethods>(null);
  const isPresentedRef = useRef(false);

  // Returns the quantity currently in cart for this scope (ticket or order)
  const getScopedQty = (optionId: number): number => {
    if (ticketId) {
      return item.ticketOptionQuantities?.[ticketId]?.find((q) => q.optionId === optionId)?.quantity ?? 0;
    }
    return item.optionQuantities.find((q) => q.optionId === optionId)?.quantity ?? 0;
  };

  // Returns the total quantity across ALL tickets for a per-ticket product option
  const getOrderWideOptionQty = (optionId: number): number => {
    return Object.values(item.ticketOptionQuantities ?? {}).reduce(
      (sum, qtys) => sum + (qtys.find((q) => q.optionId === optionId)?.quantity ?? 0),
      0,
    );
  };

  useImperativeHandle(ref, () => ({
    show: () => {
      setAddedToCart(false);
      setOptionsVisible(false);
      setShowAgeVerification(false);
      setExpandEnabled(false);
      setTimeout(() => setExpandEnabled(true), 400);
      isPresentedRef.current = true;
      modalRef.current?.present();
    },
    hide: () => {
      if (isPresentedRef.current) {
        isPresentedRef.current = false;
        modalRef.current?.dismiss();
      }
    },
  }));

  React.useEffect(() => {
    if (isExpired) {
      ref && (ref as React.RefObject<BottomSheetRef>)?.current?.hide();
    }
  }, [isExpired]);

  let isButtonDisabled: boolean;
  if (ticketId) {
    // Per-ticket: disabled when order-wide total meets max for all options
    isButtonDisabled =
      addedToCart ||
      totalStock <= 0 ||
      (productOptions?.length === 1 &&
        getOrderWideOptionQty(productOptions[0].id) >= getMaxAllowedQty(productOptions[0]));
  } else {
    isButtonDisabled =
      addedToCart ||
      totalStock <= 0 ||
      (productOptions?.length === 1 && item?.optionQuantities?.[0]?.quantity === getMaxAllowedQty(productOptions[0]));
  }

  const handleAddToCart = (option: ProductOption) => {
    const optionId = option.id;

    if (ticketId) {
      // Per-ticket: spec section 4 arithmetic
      const maxAllowed = getMaxAllowedQty(option);
      const orderWideQty = getOrderWideOptionQty(optionId);
      const headroom = maxAllowed - orderWideQty;
      if (headroom <= 0) return;

      const scopedQty = getScopedQty(optionId);
      const target = orderWideQty === 0 ? getMinQty(option) : scopedQty + 1;
      const newQty = Math.min(target, scopedQty + headroom);

      setAddedToCart(true);
      setTicketOptionQuantity(item.id, optionId, ticketId, newQty);
    } else {
      // Per-order: existing logic
      const minQty = getMinQty(option);
      setAddedToCart(true);
      const currentQty = item.optionQuantities.find((q) => q.optionId === optionId)?.quantity || 0;
      setOptionQuantity(item.id, optionId, currentQty < minQty ? minQty : currentQty + 1);
    }

    setTimeout(() => {
      isPresentedRef.current = false;
      modalRef.current?.dismiss();
    }, 1000);
  };

  const proceedWithAdd = () => {
    if (productOptions?.length > 1) {
      setOptionsVisible(true);
      return;
    }
    handleAddToCart(productOptions[0]);
  };

  const handlePressAdd = () => {
    if (item.isAgeRestricted && !isAgeVerified) {
      setShowAgeVerification(true);
      return;
    }
    proceedWithAdd();
  };

  const handleAgeConfirmed = () => {
    if (ticketId) {
      setTicketAgeVerified(ticketId);
    } else {
      setIsAgeVerified(true);
    }
    setShowAgeVerification(false);
    proceedWithAdd();
  };

  const handleAgeDeclined = () => {
    setShowAgeVerification(false);
  };

  const handlePressOption = (option: ProductOption) => {
    handleAddToCart(option);
    setOptionsVisible(false);
  };

  const handleDismiss = () => {
    setOptionsVisible(false);
  };

  const renderBackdrop = useCallback(
    (backdropProps: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop {...backdropProps} disappearsOnIndex={-1} appearsOnIndex={0} />
    ),
    [],
  );

  return (
    <BottomSheetModal
      ref={modalRef}
      enableDynamicSizing
      enableOverDrag={false}
      enablePanDownToClose={!showAgeVerification}
      handleComponent={null}
      backdropComponent={renderBackdrop}
      onChange={(index) => {
        if (index > 0) {
          modalRef.current?.snapToIndex(0);
        }
      }}
      onDismiss={() => {
        isPresentedRef.current = false;
      }}
    >
      <BottomSheetView>
        {showAgeVerification ? (
          <ReservationAgeVerificationSheet onConfirm={handleAgeConfirmed} onDecline={handleAgeDeclined} />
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
                <Pressable style={productPartStyles.tagStack}>
                  <TagBadge key={tags[0]} kind={tags[0]} />
                </Pressable>
              ) : null}
              <LottieIconButton
                source={expandAnimation}
                onPress={() => setShowImage(true)}
                size={32}
                triggerOnFinish
                disabled={!expandEnabled}
                style={styles.enlargeIcon}
              />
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
              isDisabled={isButtonDisabled}
              icon={addedToCart ? 'success' : ''}
            />
            {optionsVisible ? (
              <ScrollView
                style={styles.productOptions}
                contentContainerStyle={{ padding: 12 }}
                scrollEnabled={optionsScrollable}
                onContentSizeChange={(_w, h) => setOptionsScrollable(h > 312)}
              >
                {productOptions?.map((option, index) => {
                  const orderWideQty = ticketId
                    ? getOrderWideOptionQty(option.id)
                    : (item.optionQuantities.find((q) => q.optionId === option.id)?.quantity || 0);
                  const maxQty = getMaxAllowedQty(option);
                  const isOptionSoldOut = option.quantity === 0 || orderWideQty >= maxQty;
                  return (
                    <React.Fragment key={option.id}>
                      <Pressable
                        style={({ pressed }) => [styles.optionContainer, pressed ? styles.pressedContainer : {}]}
                        onPress={() => !isOptionSoldOut && handlePressOption(option)}
                      >
                        <Text
                          style={[styles.optionLabel, isOptionSoldOut ? styles.soldOutLabel : {}, { flexShrink: 1 }]}
                          numberOfLines={1}
                        >
                          {option.name}
                        </Text>
                        <Text style={[styles.optionLabel, isOptionSoldOut ? styles.soldOutLabel : {}]}>
                          {` - ${option.discountedPrice}${currency}`}
                        </Text>
                      </Pressable>
                      {index < productOptions.length - 1 ? <Spacer spacing={4} /> : null}
                    </React.Fragment>
                  );
                })}
              </ScrollView>
            ) : null}
          </Pressable>
        )}
        {showImage ? <ReservationImageView item={item} onClose={() => setShowImage(false)} /> : null}
      </BottomSheetView>
    </BottomSheetModal>
  );
});

export default ReservationProductSheet;

const styles = StyleSheet.create({
  container: {
    backgroundColor: Theme.colors.white,
    paddingTop: 24,
    paddingHorizontal: 16,
    paddingBottom: Platform.OS === 'android' ? 32 : 48,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  productOptions: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 32,
    backgroundColor: Theme.colors.white,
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
    height: 40,
  },
  pressedContainer: {
    backgroundColor: Theme.colors.purple[50],
  },
  optionLabel: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
  soldOutLabel: {
    color: Theme.colors.darkBlue[200],
  },
  enlargeIcon: {
    position: 'absolute',
    top: 16,
    right: 16,
    backgroundColor: Theme.colors.white,
    borderRadius: 8,
    height: 24,
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
