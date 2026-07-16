import React, { useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { StyleSheet, Text, View } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';

import { updateUser } from '@api';
import { useReservationStore, useUserStore } from '@store';
import { buildFinalizePayload } from './reservationPayloadUtils';
import { collectAmkaErrors } from './ticketPersonUtils';
import { FinalizeErrorCode, useSubmitReservation } from '../../hooks/useSubmitReservation';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import ButtonPair from '@components/buttons/ButtonPair';
import SecondaryButton from '@components/buttons/SecondaryButton';
import ReservationErrorSheet from './ReservationErrorSheet';
import ReservationProductsUpdatedSheet from './ReservationProductsUpdatedSheet';
import ReservationOlympiacosAccessSheet from './ReservationOlympiacosAccessSheet';

import { User } from '@types';
import { Theme } from '@theme';
import { PaymentMethod, PaymentMethodName, ReservationFormValues } from '../../types/reservation';

type ReservationPaymentMethodsProps = {
  onScrollToFirstError: () => void;
};

const irisLogo = require('../../../assets/images/Logo_iris.png');

const BUTTON_MAPPER: Record<string, { label: string; image?: any }> = {
  cash: { label: 'Pay later' },
  iris: { label: 'Instant money transfer', image: irisLogo },
};

const ReservationPaymentMethods = (props: ReservationPaymentMethodsProps) => {
  const t = useT();
  const { onScrollToFirstError } = props;
  const ref = useRef<ActionSheetRef>(null);
  const errorSheetRef = useRef<ActionSheetRef>(null);
  const olympiacosAccessSheetRef = useRef<ActionSheetRef>(null);
  const reservationId = useReservationStore((state) => state.reservationId);
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const ticketPersonFormFields = useReservationStore((state) => state.reservationData?.ticketPersonFormFields);
  const acceptedTerms = useReservationStore((state) => state.acceptedTerms);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const products = useReservationStore((state) => state.products);
  const donationAmount = useReservationStore((state) => state.donationAmount);
  const shouldUpdateMobile = useReservationStore((state) => state.shouldUpdateUserMobile);
  const paymentMethods = useReservationStore((state) => state.reservationData?.paymentMethods);
  const totalPrice = useReservationStore((state) => state.reservationData?.totalPrice);
  const user = useUserStore()?.user;
  const { getValues, handleSubmit, setError, watch } = useFormContext<ReservationFormValues>();
  const billingType = watch('billing.type');
  const { mutate: updateUserData } = useMutation({
    mutationFn: (userData: Partial<User>) => updateUser(userData),
  });
  const {
    submitReservation,
    isSubmitting: isSubmittingReservation,
    isProductsUpdated,
    clearProductsUpdated,
  } = useSubmitReservation();
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethodName>('smart');
  const isFreeOrder = totalPrice === 0;
  const isInvoice = billingType === 'invoice';
  const alternativePaymentMethods = paymentMethods?.filter(
    (method: PaymentMethod) => method.isActive && method.type !== 0 && method.name !== '' && !isFreeOrder && !isInvoice,
  );

  const handleSubmitButton = (paymentMethod: PaymentMethodName) => {
    setSelectedPaymentMethod(paymentMethod);
    handleSubmit(
      (values) => {
        // AMKA duplicate + kids ticket age cap
        const amkaErrors = collectAmkaErrors(tickets ?? [], ticketPersonData, ticketPersonFormFields ?? [], {
          amkaNotMinor: t('This AMKA does not meet the age requirement for a kids ticket (under 16).'),
          amkaDuplicate: t('The same AMKA cannot be used for more than one ticket.'),
        });
        if (amkaErrors.length > 0) {
          for (const err of amkaErrors) {
            setError(`ticketPersonData.${err.ticketId}.${err.attributeId}` as any, { message: err.message });
          }
          setTimeout(() => onScrollToFirstError?.(), 0);
          return;
        }

        // Foreign company billing — all fields required when isGreekCompany === false
        if (values.billing.type === 'invoice' && values.billing.isGreekCompany === false) {
          const foreignFields = [
            'companyName',
            'business',
            'taxOffice',
            'address',
            'city',
            'postalCode',
            'country',
          ] as const;
          let hasForeignError = false;
          for (const fieldName of foreignFields) {
            if (!values.billing[fieldName]?.trim()) {
              setError(`billing.${fieldName}` as any, { message: t('This field is required') });
              hasForeignError = true;
            }
          }
          if (hasForeignError) {
            setTimeout(() => onScrollToFirstError?.(), 0);
            return;
          }
        }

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
          paymentMethod,
          reservationId ?? '',
          products,
          tickets ?? [],
          ticketPersonData,
          ticketPersonFormFields ?? [],
          donationAmount,
          acceptedTerms,
          countryCodes,
        );
        submitReservation(payload).then((finalizeError) => {
          if (!finalizeError) return;
          if (finalizeError.perFieldErrors && Object.keys(finalizeError.perFieldErrors).length > 0) {
            for (const [ticketId, fieldErrors] of Object.entries(finalizeError.perFieldErrors)) {
              for (const [attributeId, message] of Object.entries(fieldErrors)) {
                setError(`ticketPersonData.${ticketId}.${attributeId}` as any, { message });
              }
            }
            setTimeout(() => onScrollToFirstError?.(), 0);
          } else if (finalizeError.errorCode === FinalizeErrorCode.OlympiacosAccessDenied) {
            olympiacosAccessSheetRef.current?.show();
          } else if (!isProductsUpdated) {
            // product errors are handled by the products-updated sheet; only show generic for others
            errorSheetRef.current?.show();
          }
        });
      },
      () => {
        setTimeout(() => onScrollToFirstError?.(), 0);
      },
    )();
  };

  const handlePressSubmit = (paymentMethod: PaymentMethodName) => {
    ref?.current?.hide();
    handleSubmitButton(paymentMethod);
  };

  return (
    <>
      {alternativePaymentMethods?.length === 0 ? (
        <PrimaryButton
          primaryLabel={t('Payment')}
          onPress={() => handleSubmitButton('smart')}
          isLoading={isSubmittingReservation}
          isDisabled={isSubmittingReservation}
        />
      ) : (
        <ButtonPair
          primaryLabel={t('Pay now')}
          secondaryLabel={t('Other options')}
          onPrimaryPress={() => handleSubmitButton('smart')}
          horizontal
          onSecondaryPress={() => ref?.current?.show()}
          primaryFirst
        />
      )}
      <ReservationErrorSheet
        ref={errorSheetRef}
        onDismiss={() => setTimeout(() => handleSubmitButton(selectedPaymentMethod), 300)}
      />
      <ReservationProductsUpdatedSheet visible={isProductsUpdated} onDismiss={clearProductsUpdated} />
      <ReservationOlympiacosAccessSheet ref={olympiacosAccessSheetRef}/>
      <ActionSheet ref={ref}>
        <View style={styles.container}>
          <Text style={styles.title}>{t('Book now & pay later')}</Text>
          <Spacer spacing={24} />
          <Text style={styles.subtitle}>{t('Payment should be completed before your reservation expires.')}</Text>
          <Spacer spacing={24} />
          <PrimaryButton
            primaryLabel={t('Pay now')}
            onPress={() => handlePressSubmit('smart')}
            isLoading={isSubmittingReservation}
            isDisabled={isSubmittingReservation}
          />
          {alternativePaymentMethods?.map((method: PaymentMethod) => {
            const button = BUTTON_MAPPER[method.name];
            return (
              <React.Fragment key={method.type}>
                <Spacer spacing={16} />
                <SecondaryButton
                  label={button?.label ?? method.name}
                  image={button?.image}
                  onPress={() => handlePressSubmit(method?.name)}
                  outline={true}
                  isDisabled={isSubmittingReservation}
                />
              </React.Fragment>
            );
          })}
        </View>
      </ActionSheet>
    </>
  );
};

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, paddingTop: 24 },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.normal,
    includeFontPadding: false,
  },
});

export default ReservationPaymentMethods;
