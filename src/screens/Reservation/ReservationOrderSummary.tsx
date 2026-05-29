import React, { useMemo } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScrollView } from 'react-native-gesture-handler';

import { updateUser } from '../../api/user';
import { useOrderTotal } from '../../hooks/useOrderTotal';
import { useReservationStore, useUserStore } from '@store';

import { IconButton, PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import TicketSummarySection from './TicketSummarySection';
import ProductSummarySection from './ProductSummarySection';
import ShippingSection from './ShippingSection';

import { Theme } from '@theme';
import { User } from '@types';

const ReservationOrderSummary = () => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [collapsedHeight, setCollapsedHeight] = React.useState<number | undefined>(undefined);
  const currency = useReservationStore((state) => state.reservationData?.currency);
  const shippingFee = useReservationStore((state) => state.shippingFee);
  const shouldUpdateMobile = useReservationStore((state) => state.shouldUpdateUserMobile);
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const products = useReservationStore((state) => state.products);
  const setOptionQuantity = useReservationStore((state) => state.setOptionQuantity);
  const ticketsTotal = useMemo(() => tickets?.reduce((sum, t) => sum + (t.price ?? 0), 0), [tickets]);
  const total = useOrderTotal(ticketsTotal, shippingFee ?? 0);
  const cartProducts = products.filter((p) => p.optionQuantities.some((q) => q.quantity > 0));
  const canShip = cartProducts.some((p) => p.canBeShipped);
  const user = useUserStore()?.user;
  const { getValues, handleSubmit } = useFormContext();
  const { mutate: updateUserData } = useMutation({
    mutationFn: (userData: Partial<User>) => updateUser(userData),
  });

  const handleSubmitButton = () => {
    if (shouldUpdateMobile) {
      handleSubmit(() =>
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
        }),
      )();
    } else {
      handleSubmit(() => {})();
    }
  };

  return (
    <View
      onLayout={(e) => {
        if (!collapsedHeight) setCollapsedHeight(e.nativeEvent.layout.height);
      }}
      style={[
        styles.container,
        { paddingBottom: insets.bottom + 16 },
        !isExpanded && collapsedHeight ? { maxHeight: collapsedHeight } : undefined,
      ]}
    >
      <View style={styles.row}>
        <Text style={styles.total}>
          {t('Total')}{' '}
          <Text style={styles.totalNumber}>
            {total?.toFixed(2)} {currency}
          </Text>
        </Text>
        <Pressable style={styles.row} onPress={() => setIsExpanded((prev) => !prev)}>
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
      {isExpanded ? (
        <ScrollView bounces={false}>
          <Spacer spacing={16} />
          <TicketSummarySection tickets={tickets ?? []} currency={currency} />
          {cartProducts.length > 0 ? (
            <ProductSummarySection products={cartProducts} currency={currency} onQuantityChange={setOptionQuantity} />
          ) : null}
          {canShip ? <ShippingSection shippingFee={shippingFee} currency={currency} /> : null}
        </ScrollView>
      ) : null}
      <Spacer spacing={16} />
      <Divider />
      <Spacer spacing={16} />
      <PrimaryButton primaryLabel={t('Payment')} onPress={handleSubmitButton} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  container: {
    paddingHorizontal: 16,
    paddingTop: 24,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: Theme.colors.white,
    elevation: 4,
    shadowColor: Theme.colors.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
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
