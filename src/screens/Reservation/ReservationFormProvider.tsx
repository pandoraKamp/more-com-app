import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useForm, FormProvider } from 'react-hook-form';
import { BottomSheetRef } from '@components/BottomSheet';

import { DeliveryMethod, ReservationFormValues } from '../../types/reservation';
import type { User } from '../../types';
import { Theme } from '@theme';
import ReservationForm from './ReservationForm';

type Props = {
  user: User | undefined;
  summaryRef: React.RefObject<BottomSheetRef | null>;
  insets: { top: number };
};

const ReservationFormProvider = ({ user, summaryRef, insets }: Props) => {
  const [prefix, number] = user?.phonenumber ? user.phonenumber.split(' ') : ['', ''];
  const form = useForm<ReservationFormValues>({
    mode: 'onSubmit',
    reValidateMode: 'onSubmit',
    defaultValues: {
      phonenumber: number || '',
      email: user?.email || '',
      firstName: user?.firstName || '',
      lastName: user?.lastName || '',
      countryCode: prefix || '30',
      deliveryMethodId: null as unknown as DeliveryMethod,
      shippingStreet: '',
      shippingNumber: '',
      shippingPostcode: '',
      shippingArea: '',
      shippingCity: '',
      shippingCountry: '',
      billing: {
        type: 'receipt',
        vatNumber: '',
        companyName: '',
        business: '',
        taxOffice: '',
        address: '',
        city: '',
        postalCode: '',
        country: '',
      },
      acceptedToS: false,
      acceptedReceiveUpdates: false,
      merchantTerms: {},
    },
  });

  return (
    <FormProvider {...form}>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <ReservationForm summaryRef={summaryRef} />
      </View>
    </FormProvider>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.white,
  },
});

export default ReservationFormProvider;
