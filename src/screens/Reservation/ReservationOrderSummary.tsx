import React, { forwardRef, useEffect, useMemo, useRef, useState } from 'react';
import { calculateShippingFee } from '../../utils/calculateShippingFee';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { GestureDetector } from 'react-native-gesture-handler';
import { BottomSheetRef } from '@components/BottomSheet';

import { useOrderTotal } from '../../hooks/useOrderTotal';
import { useReservationStore } from '@store';
import { useOrderSummaryAnimation } from '../../hooks/useOrderSummaryAnimation';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import TicketSummarySection from './TicketSummarySection';
import ProductSummarySection from './ProductSummarySection';
import PerTicketProductSummarySection from './PerTicketProductSummarySection';
import ShippingSection from './ShippingSection';
import DonationSection from './DonationSection';
import CollectSection from './CollectSection';
import ReservationPaymentMethods from './ReservationPaymentMethods';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { DeliveryMethod, ReservationFormValues } from '../../types/reservation';

type Props = { onScrollToFirstError?: () => void };


const ReservationOrderSummary = forwardRef<BottomSheetRef, Props>(({ onScrollToFirstError }, ref) => {
  const t = useT();
  const {
    bottomBarAnimStyle,
    isExpanded,
    collapse,
    toggle,
    onPeekLayout,
    onDrawerLayout,
    panGesture,
    drawerAnimStyle,
  } = useOrderSummaryAnimation(ref);
  const [bottomBarHeight, setBottomBarHeight] = useState(0);
  const hasToggled = useRef(false);
  const currency = useReservationStore((state) => state.reservationData?.currency);
  const donationAmount = useReservationStore((state) => state.donationAmount);
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const products = useReservationStore((state) => state.products);
  const setOptionQuantity = useReservationStore((state) => state.setOptionQuantity);
  const setTicketOptionQuantity = useReservationStore((state) => state.setTicketOptionQuantity);
  const ticketsTotal = useMemo(() => tickets?.reduce((sum, t) => sum + (t.price ?? 0), 0) ?? 0, [tickets]);

  const perOrderCartProducts = products.filter(
    (p) => !p.isPerTicket && p.optionQuantities.some((q) => q.quantity > 0),
  );
  const perTicketCartProducts = products.filter(
    (p) => p.isPerTicket && Object.values(p.ticketOptionQuantities).some((qtys) => qtys.some((q) => q.quantity > 0)),
  );
  const hasPerTicketInCart = perTicketCartProducts.length > 0;
  const cartProducts = products.filter(
    (p) => p.optionQuantities.some((q) => q.quantity > 0) ||
           Object.values(p.ticketOptionQuantities).some((qtys) => qtys.some((q) => q.quantity > 0)),
  );
  const orderedTicketIds = useMemo(() => (tickets ?? []).map((t) => String(t.id)), [tickets]);
  const canShip = cartProducts.some((p) => p.canBeShipped);
  const { watch } = useFormContext<ReservationFormValues>();
  const deliveryMethod = watch('deliveryMethodId');
  const shippingFee = useMemo(
    () => (deliveryMethod === DeliveryMethod.Ship ? calculateShippingFee(cartProducts, 'GR') : 0),
    [deliveryMethod, cartProducts],
  );
  const total = useOrderTotal(ticketsTotal, shippingFee);

  // On Android, edge-to-edge (setDecorFitsSystemWindows=false) causes the RN view to shrink
  // when the keyboard opens via WindowInsetsCompat, regardless of windowSoftInputMode.
  // We track the window height shrinkage and translate the sheet back down to compensate.
  const { height: windowHeight } = useWindowDimensions();
  const baseWindowHeight = useRef(windowHeight);
  const kbCompensation = useSharedValue(0);
  useEffect(() => {
    kbCompensation.value = Math.max(0, baseWindowHeight.current - windowHeight);
  }, [windowHeight, kbCompensation]);
  const kbCompensationStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: kbCompensation.value }],
  }));

  const handlePressToggle = () => {
    hasToggled.current = true;
    toggle();
  };

  return (
    <Animated.View style={[styles.sheetWrapper, kbCompensationStyle]} pointerEvents="box-none">
      {/* Backdrop */}
      {isExpanded ? <Pressable style={styles.backdrop} onPress={collapse} /> : null}
      {/* Drawer — slides up above the bottom bar, peeks at header height when collapsed */}
      <Animated.View style={[styles.drawer, { bottom: bottomBarHeight }, drawerAnimStyle]} onLayout={onDrawerLayout}>
        {/* Peek section: always visible when the drawer is shown */}
        <GestureDetector gesture={panGesture}>
          <View onLayout={onPeekLayout} style={styles.peekSection}>
            <Spacer spacing={16} />
            <View style={styles.barRow}>
              <Text style={styles.total}>
                {t('Total')}{' '}
                <Text style={styles.totalNumber}>
                  {total?.toFixed(2)}
                  {currency}
                </Text>
              </Text>
              <Pressable style={styles.toggle} onPress={handlePressToggle}>
                <Text style={styles.detailLabel}>{isExpanded ? t('Hide details') : t('View details')}</Text>
                <Spacer spacing={8} horizontal />
                <View style={styles.button}>
                  <MoreIcons name={isExpanded ? 'chevron-down' : 'chevron-up'} size={24} />
                </View>
              </Pressable>
            </View>
          </View>
        </GestureDetector>
        <ScrollView bounces={false} contentContainerStyle={styles.drawerContent} showsVerticalScrollIndicator={false}>
          <TicketSummarySection tickets={tickets ?? []} currency={currency} />
          {hasPerTicketInCart ? (
            <PerTicketProductSummarySection
              products={perTicketCartProducts}
              orderedTicketIds={orderedTicketIds}
              currency={currency}
              onQuantityChange={setTicketOptionQuantity}
            />
          ) : null}
          {perOrderCartProducts.length > 0 ? (
            <ProductSummarySection
              products={perOrderCartProducts}
              currency={currency}
              onQuantityChange={setOptionQuantity}
              title={hasPerTicketInCart ? t('Other products') : undefined}
            />
          ) : null}
          {donationAmount > 0 || !isExpanded ? (
            <View style={{ opacity: donationAmount ? 1 : 0 }}>
              <DonationSection donationAmount={donationAmount || 0} currency={currency} />
            </View>
          ) : null}
          {canShip && deliveryMethod === DeliveryMethod.Ship ? (
            <ShippingSection shippingFee={shippingFee} currency={currency} />
          ) : null}
          {cartProducts.length > 0 && deliveryMethod === DeliveryMethod.Collect ? <CollectSection /> : null}
          <Spacer spacing={16} />
          <Divider fullWidth color={Theme.colors.grey[600]} />
          <Spacer spacing={16} />
        </ScrollView>
      </Animated.View>
      {/* Fixed bottom bar */}
      <Animated.View
        style={[styles.bottomBar, { paddingBottom: Platform.OS === 'android' ? 32 : 48 }, bottomBarAnimStyle]}
        onLayout={(e) => setBottomBarHeight(e.nativeEvent.layout.height)}
      >
        <ReservationPaymentMethods onScrollToFirstError={onScrollToFirstError ?? (() => {})} onDismiss={collapse} />
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  sheetWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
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
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  totalNumber: {
    marginLeft: 4,
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
  },
  detailLabel: {
    fontSize: Theme.fonts.fontSize.caption,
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
  button: {
    height: 28,
    width: 28,
    borderRadius: 14,
    borderWidth: 1.2,
    borderColor: Theme.colors.grey[600],
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default ReservationOrderSummary;
