import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { LayoutChangeEvent, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ActionSheetRef } from 'react-native-actions-sheet';

import { updateUser } from '../../api/user';
import { useOrderTotal } from '../../hooks/useOrderTotal';
import { useReservationStore, useUserStore } from '@store';
import { buildFinalizePayload } from './reservationPayloadUtils';

import { IconButton, PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import TicketSummarySection from './TicketSummarySection';
import ProductSummarySection from './ProductSummarySection';
import ShippingSection from './ShippingSection';
import DonationSection from './DonationSection';
import CollectSection from './CollectSection';

import { useSubmitReservation } from '../../hooks/useSubmitReservation';

import { Theme } from '@theme';
import { User } from '@types';
import { DeliveryMethod, ReservationFormValues } from '../../types/reservation';

const SPRING = { damping: 20, stiffness: 180, overshootClamping: true } as const;

type Props = { onScrollToFirstError?: () => void };

const ReservationOrderSummary = forwardRef<ActionSheetRef, Props>(({ onScrollToFirstError }, ref) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [bottomBarHeight, setBottomBarHeight] = useState(0);
  const currency = useReservationStore((state) => state.reservationData?.currency);
  const shippingFee = useReservationStore((state) => state.shippingFee);
  const donationAmount = useReservationStore((state) => state.donationAmount);
  const shouldUpdateMobile = useReservationStore((state) => state.shouldUpdateUserMobile);
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const products = useReservationStore((state) => state.products);
  const setOptionQuantity = useReservationStore((state) => state.setOptionQuantity);
  const reservationId = useReservationStore((state) => state.reservationId);
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const ticketPersonFormFields = useReservationStore((state) => state.reservationData?.ticketPersonFormFields);
  const acceptedTerms = useReservationStore((state) => state.acceptedTerms);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const ticketsTotal = useMemo(() => tickets?.reduce((sum, t) => sum + (t.price ?? 0), 0), [tickets]);
  const total = useOrderTotal(ticketsTotal, shippingFee ?? 0);
  const cartProducts = products.filter((p) => p.optionQuantities.some((q) => q.quantity > 0));
  const canShip = cartProducts.some((p) => p.canBeShipped);
  const user = useUserStore()?.user;
  const { getValues, handleSubmit } = useFormContext<ReservationFormValues>();
  const { mutate: updateUserData } = useMutation({
    mutationFn: (userData: Partial<User>) => updateUser(userData),
  });
  const deliveryMethod = getValues('deliveryMethodId');
  // Bottom bar slide-in (show/hide API)
  const slideY = useSharedValue(400);

  useImperativeHandle(ref, () => ({
    show: () => {
      slideY.value = withSpring(0, SPRING);
    },
    hide: () => {
      slideY.value = withSpring(400, SPRING);
    },
    setModalVisible: (v) => {
      slideY.value = withSpring(v ? 0 : 400, SPRING);
    },
    snapToOffset: () => {},
    snapToIndex: () => {},
    snapToRelativeOffset: () => {},
    handleChildScrollEnd: () => {},
    currentSnapIndex: () => 0,
    modifyGesturesForLayout: () => {},
    isGestureEnabled: () => false,
    isOpen: () => slideY.value === 0,
    ev: { subscribe: () => () => {}, publish: () => {} } as any,
    keyboardHandler: () => {},
    currentPayload: () => undefined as never,
  }));

  const {
    submitReservation,
    isSubmitting: isSubmittingReservation,
    error: submitError,
    clearError: clearSubmitError,
  } = useSubmitReservation();

  const bottomBarAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: slideY.value }],
  }));

  // Drawer slide-up animation (peeks at peek section height when collapsed)
  const drawerTranslateY = useSharedValue(1000);
  const drawerHeightRef = useRef(0);
  const peekHeightRef = useRef(0);

  const onPeekLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) peekHeightRef.current = h;
  };

  const onDrawerLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) {
      drawerHeightRef.current = h;
      if (!isExpanded) {
        drawerTranslateY.value = h - peekHeightRef.current;
      }
    }
  };

  const collapse = () => setIsExpanded(false);

  useEffect(() => {
    const collapsedOffset = drawerHeightRef.current - peekHeightRef.current;
    drawerTranslateY.value = withSpring(isExpanded ? 0 : collapsedOffset || 1000, SPRING);
  }, [isExpanded, drawerTranslateY]);

  const drawerAnimStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: drawerTranslateY.value }],
  }));

  // Swipe-to-collapse gesture on the peek/handle section
  const isExpandedRef = useRef(false);
  useEffect(() => {
    isExpandedRef.current = isExpanded;
  }, [isExpanded]);

  const panGesture = Gesture.Pan()
    .runOnJS(true)
    .onUpdate((e) => {
      if (!isExpandedRef.current || e.translationY <= 0) return;
      const collapsedOffset = drawerHeightRef.current - peekHeightRef.current;
      drawerTranslateY.value = Math.min(e.translationY, collapsedOffset);
    })
    .onEnd((e) => {
      if (!isExpandedRef.current) return;
      const collapsedOffset = drawerHeightRef.current - peekHeightRef.current;
      const shouldCollapse = e.velocityY > 200 || e.translationY > collapsedOffset * 0.2;
      if (shouldCollapse) {
        setIsExpanded(false);
      } else {
        drawerTranslateY.value = withSpring(0, SPRING);
      }
    });

  const handleSubmitButton = () => {
    handleSubmit(
      (values) => {
        if (shouldUpdateMobile) {
          updateUserData({
            id: user?.id,
            phonenumber: `${getValues('countryCode') ?? '30'} ${getValues('phonenumber')}`,
            userName: user?.userName,
            email: user?.email,
            firstName: user?.firstName,
            lastName: user?.lastName,
            birthDate: user?.birthDate,
            isTellerUser: user?.isTellerUser,
            isVivaUser: user?.isVivaUser,
            culture: user?.culture,
            locale: user?.locale,
            profilePhoto: user?.profilePhoto,
            returnUrl: user?.returnUrl,
            siteapp: user?.siteapp,
            country: user?.country,
            update_profilePhoto: false,
            city: user?.city,
          });
        }

        const payload = buildFinalizePayload(
          values,
          'Smart',
          reservationId ?? '',
          products,
          tickets ?? [],
          ticketPersonData,
          ticketPersonFormFields ?? [],
          donationAmount,
          acceptedTerms,
          countryCodes,
        );
        submitReservation(payload);
      },
      () => { onScrollToFirstError?.(); }, // form is invalid — scroll to the first problematic field
    )();
  };

  return (
    <>
      {/* Backdrop */}
      {isExpanded ? <Pressable style={styles.backdrop} onPress={collapse} /> : null}
      {/* Drawer — slides up above the bottom bar, peeks at header height when collapsed */}
      <Animated.View style={[styles.drawer, { bottom: bottomBarHeight }, drawerAnimStyle]} onLayout={onDrawerLayout}>
        {/* Peek section: always visible when the drawer is shown */}
        <GestureDetector gesture={panGesture}>
        <View onLayout={onPeekLayout} style={styles.peekSection}>
          <Spacer spacing={24} />
          <View style={styles.barRow}>
            <Text style={styles.total}>
              {t('Total')}{' '}
              <Text style={styles.totalNumber}>
                {total?.toFixed(2)} {currency}
              </Text>
            </Text>
            <Pressable style={styles.toggle} onPress={() => setIsExpanded((prev) => !prev)}>
              <Text style={styles.detailLabel}>{isExpanded ? t('Hide details') : t('View details')}</Text>
              <Spacer spacing={8} horizontal />
              <View style={styles.chevron}>
                <IconButton
                  name={isExpanded ? 'chevron-down' : 'chevron-up'}
                  size={20}
                  color={Theme.colors.darkBlue[900]}
                  onPress={() => setIsExpanded((prev) => !prev)}
                />
              </View>
            </Pressable>
          </View>
        </View>
        </GestureDetector>
        <ScrollView bounces={false} contentContainerStyle={styles.drawerContent} showsVerticalScrollIndicator={false}>
          <TicketSummarySection tickets={tickets ?? []} currency={currency} />
          {cartProducts.length > 0 ? (
            <ProductSummarySection products={cartProducts} currency={currency} onQuantityChange={setOptionQuantity} />
          ) : null}
          {donationAmount ? <DonationSection donationAmount={donationAmount} currency={currency} /> : null}
          {canShip ? <ShippingSection shippingFee={shippingFee} currency={currency} /> : null}
          {deliveryMethod === DeliveryMethod.Collect ? <CollectSection /> : null}
          <Spacer spacing={16} />
          <Divider />
          <Spacer spacing={16} />
        </ScrollView>
      </Animated.View>
      {/* Fixed bottom bar */}
      <View
        style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }, bottomBarAnimStyle]}
        onLayout={(e) => setBottomBarHeight(e.nativeEvent.layout.height)}
      >
        <PrimaryButton
          primaryLabel={t('Payment')}
          onPress={handleSubmitButton}
          isLoading={isSubmittingReservation}
          isDisabled={isSubmittingReservation}
        />
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: -2000,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  drawer: {
    position: 'absolute',
    left: 0,
    right: 0,
    maxHeight: '80%',
    backgroundColor: Theme.colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    shadowColor: Theme.colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 8,
  },
  drawerContent: {
    paddingHorizontal: 16,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Theme.colors.grey[300],
  },
  peekSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  total: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  totalNumber: {
    marginLeft: 4,
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  detailLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
  chevron: {
    height: 24,
    width: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ReservationOrderSummary;
