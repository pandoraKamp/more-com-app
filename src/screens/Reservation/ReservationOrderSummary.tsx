import React from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { updateUser } from '../../api/user';
import { useReservationStore, useUserStore } from '@store';

import { PrimaryButton } from '@components/buttons';
import Spacer from '@components/Spacer';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { User } from '@types';

type ReservationOrderSummaryProps = {};

const ReservationOrderSummary = (props: ReservationOrderSummaryProps) => {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [collapsedHeight, setCollapsedHeight] = React.useState<number | undefined>(undefined);
  const currency = useReservationStore((state) => state.reservationData?.currency);
  const totalPrice = useReservationStore((state) => state.reservationData?.totalPrice);
  const shippingFee = useReservationStore((state) => state.shippingFee);
  const shouldUpdateMobile = useReservationStore((state) => state.shouldUpdateUserMobile);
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
          update_city: false,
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
            {((totalPrice ?? 0) + shippingFee).toFixed(2)} {currency}
          </Text>
        </Text>
        <Pressable style={styles.row} onPress={() => setIsExpanded((prev) => !prev)}>
          <Text style={styles.viewDetails}>{t('View details')}</Text>
          <Spacer spacing={8} horizontal />
          <View style={styles.chevron}>
            <MoreIcons name={isExpanded ? 'chevron-down' : 'chevron-up'} size={20} color={Theme.colors.darkBlue[900]} />
          </View>
        </Pressable>
      </View>
      {isExpanded && shippingFee > 0 ? (
        <>
          <Spacer spacing={8} />
          <View style={styles.row}>
            <Text style={styles.detailLabel}>{t('Shipping')}</Text>
            <Text style={styles.detailValue}>
              {shippingFee.toFixed(2)} {currency}
            </Text>
          </View>
        </>
      ) : null}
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
  viewDetails: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[600],
  },
  detailLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[600],
  },
  detailValue: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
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
