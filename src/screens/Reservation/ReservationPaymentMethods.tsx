import React, { useRef, useState } from 'react';
import { useT } from '@transifex/react';
import { useFormContext } from 'react-hook-form';
import { Keyboard, StyleSheet, Text } from 'react-native';
import { BottomSheetRef } from '@components/BottomSheet';

import { fetchUser, updateUser } from '@api';
import { mapUserData } from '../../mappings/getUser';
import { useReservationStore, useUserStore } from '@store';
import { buildFinalizePayload } from './reservationPayloadUtils';
import { collectAmkaErrors } from './ticketPersonUtils';
import { getMinimumViolations } from '../../helpers/reservationProducts';
import { FinalizeErrorCode, PRODUCT_ERROR_CODES, useSubmitReservation } from '../../hooks/useSubmitReservation';

import Spacer from '@components/Spacer';
import BottomSheet from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import ButtonPair from '@components/buttons/ButtonPair';
import SecondaryButton from '@components/buttons/SecondaryButton';
import ReservationErrorSheet from './ReservationErrorSheet';
import ReservationProductsUpdatedSheet from './ReservationProductsUpdatedSheet';
import ReservationOlympiacosAccessSheet from './ReservationOlympiacosAccessSheet';
import ReservationMinimumViolationSheet from './ReservationMinimumViolationSheet';
import { buildViolationMessages, buildViolationMessagesFromServer } from './ReservationMinimumViolationSheet';

import { Theme } from '@theme';
import { PaymentMethod, PaymentMethodName, ReservationFormValues } from '../../types/reservation';

type ReservationPaymentMethodsProps = {
  onScrollToFirstError: () => void;
  onDismiss: () => void;
};

const irisLogo = require('../../../assets/images/Logo_iris.png');

const BUTTON_MAPPER: Record<string, { label: string; image?: any }> = {
  cash: { label: 'Pay later' },
  iris: { label: 'Instant money transfer', image: irisLogo },
};

const ReservationPaymentMethods = (props: ReservationPaymentMethodsProps) => {
  const t = useT();
  const { onScrollToFirstError, onDismiss } = props;
  const ref = useRef<BottomSheetRef>(null);
  const errorSheetRef = useRef<BottomSheetRef>(null);
  const olympiacosAccessSheetRef = useRef<BottomSheetRef>(null);
  const violationSheetRef = useRef<BottomSheetRef>(null);
  const [violationMessages, setViolationMessages] = useState<string[]>([]);
  const reservationId = useReservationStore((state) => state.reservationId ?? state.reservationData?.reservationId);
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const ticketPersonFormFields = useReservationStore((state) => state.reservationData?.ticketPersonFormFields);
  const acceptedTerms = useReservationStore((state) => state.acceptedTerms);
  const countryCodes = useReservationStore((state) => state.countryCodes);
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const products = useReservationStore((state) => state.products);
  const donationAmount = useReservationStore((state) => state.donationAmount);
  const shouldUpdateMobile = useReservationStore((state) => state.shouldUpdateUserMobile);
  const paymentMethods = useReservationStore((state) => state.reservationData?.paymentMethods);
  const totalPrice = useReservationStore((state) => state.totalAmount);
  const user = useUserStore()?.user;
  const setUser = useUserStore()?.setUser;
  const { getValues, handleSubmit, setError, watch } = useFormContext<ReservationFormValues>();
  const billingType = watch('billing.type');
  const onSuccess = () => {
    ref?.current?.hide();
  };
  const {
    submitReservation,
    isSubmitting: isSubmittingReservation,
    isProductsUpdated,
    clearProductsUpdated,
  } = useSubmitReservation(onSuccess);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethodName>('smart');
  const isFreeOrder = totalPrice === 0;
  const isInvoice = billingType === 'invoice';
  const alternativePaymentMethods = paymentMethods?.filter(
    (method: PaymentMethod) => method.isActive && method.type !== 0 && method.name !== '' && !isFreeOrder && !isInvoice,
  );
  const primaryLabel = isFreeOrder ? 'Continue' : 'Payment';
  const [loadingPaymentMethod, setLoadingPaymentMethod] = useState<PaymentMethodName | null>(null);

  const handleSubmitButton = (paymentMethod: PaymentMethodName) => {
    Keyboard.dismiss();
    onDismiss();
    setSelectedPaymentMethod(paymentMethod);
    setLoadingPaymentMethod(paymentMethod);

    // Pre-validate per-ticket product minimums before form validation (spec §4)
    // Runs outside handleSubmit so it takes priority even when form has errors.
    const orderedTicketIds = (tickets ?? []).map((t) => String(t.id));
    const minimumViolations = getMinimumViolations(products, orderedTicketIds);
    if (minimumViolations.length > 0) {
      const and = t('and');
      const msgs = buildViolationMessages(
        minimumViolations,
        orderedTicketIds,
        and,
        (name, qty, ticket) => t("Each ticket needs at least {qty} of {name}. Check ticket {ticket}.", { qty, name, ticket }),
        (name, qty, tks) => t("Each ticket needs at least {qty} of {name}. Check tickets {tks}.", { qty, name, tks }),
      );
      setViolationMessages(msgs);
      violationSheetRef.current?.show();
      setLoadingPaymentMethod(null);
      return;
    }

    handleSubmit(
      async (values) => {
        const amkaErrors = collectAmkaErrors(tickets ?? [], ticketPersonData, ticketPersonFormFields ?? [], {
          amkaNotMinor: t('This AMKA does not meet the age requirement for a kids ticket (under 16).'),
          amkaDuplicate: t('The same AMKA cannot be used for more than one ticket.'),
        });
        if (amkaErrors.length > 0) {
          for (const err of amkaErrors) {
            setError(`ticketPersonData.${err.ticketId}.${err.attributeId}` as any, { message: err.message });
          }
          setLoadingPaymentMethod(null);
          setTimeout(() => onScrollToFirstError?.(), 0);
          return;
        }

        if (shouldUpdateMobile) {
          try {
            const formEmail = getValues('email')?.trim();
            const storedEmail = user?.email?.trim() ?? '';
            const shouldUpdateEmail = !storedEmail && !!formEmail;
            await updateUser({
              id: user?.id,
              phonenumber: `${getValues('countryCode') ?? '30'} ${getValues('phonenumber')}`,
              userName: user?.userName,
              email: shouldUpdateEmail ? formEmail : storedEmail || undefined,
              update_email: shouldUpdateEmail,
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
            const updatedUser = await fetchUser();
            setUser(mapUserData(updatedUser));
          } catch {}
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
        submitReservation(payload)
          .catch(() => {
            setLoadingPaymentMethod(null);
          })
          .then((finalizeError) => {
            if (!finalizeError) return;
            if (finalizeError.perFieldErrors && Object.keys(finalizeError.perFieldErrors).length > 0) {
              for (const [ticketId, fieldErrors] of Object.entries(finalizeError.perFieldErrors)) {
                for (const [attributeId, message] of Object.entries(fieldErrors)) {
                  setError(`ticketPersonData.${ticketId}.${attributeId}` as any, { message });
                }
              }
              onDismiss();
              setTimeout(() => onScrollToFirstError?.(), 0);
            } else if (finalizeError.errorCode === FinalizeErrorCode.OlympiacosAccessDenied) {
              olympiacosAccessSheetRef.current?.show();
            } else if (finalizeError.errorCode === FinalizeErrorCode.ProductMinimumQuantityNotMet) {
              // 40007: show violation modal, do NOT refetch (spec §9.4)
              const and = t('and');
              const single = (name: string, qty: number, ticket: string) =>
                t("Each ticket needs at least {qty} of {name}. Check ticket {ticket}.", { qty, name, ticket });
              const plural = (name: string, qty: number, tks: string) =>
                t("Each ticket needs at least {qty} of {name}. Check tickets {tks}.", { qty, name, tks });
              const perOrder = (name: string, qty: number, inCart: number) =>
                t(
                  "To proceed to checkout you need to add at least {qty} of {name} to your order (currently {inCart}).",{ qty, name, inCart }
                );
              const serverMessages = buildViolationMessagesFromServer(
                finalizeError.minimumViolationMetadata,
                and,
                single,
                plural,
                perOrder,
              );
              if (serverMessages.length > 0) {
                setViolationMessages(serverMessages);
                violationSheetRef.current?.show();
              } else {
                // Fallback: show generic error sheet
                errorSheetRef.current?.show();
              }
            } else if (!finalizeError.errorCode || !PRODUCT_ERROR_CODES.has(finalizeError.errorCode as any)) {
              errorSheetRef.current?.show();
            }
          });
      },
      () => {
        // Also run AMKA cross-validation so those errors are visible alongside missing-field errors
        const amkaErrors = collectAmkaErrors(tickets ?? [], ticketPersonData, ticketPersonFormFields ?? [], {
          amkaNotMinor: t('This AMKA does not meet the age requirement for a kids ticket (under 16).'),
          amkaDuplicate: t('The same AMKA cannot be used for more than one ticket.'),
        });
        for (const err of amkaErrors) {
          setError(`ticketPersonData.${err.ticketId}.${err.attributeId}` as any, { message: err.message });
        }
        setLoadingPaymentMethod(null);
        ref?.current?.hide();
        setTimeout(() => onScrollToFirstError?.(), 0);
      },
    )();
  };

  const handlePressSubmit = (paymentMethod: PaymentMethodName) => {
    setLoadingPaymentMethod(paymentMethod);
    handleSubmitButton(paymentMethod);
  };

  React.useEffect(() => {
    if (!isSubmittingReservation) setLoadingPaymentMethod(null);
  }, [isSubmittingReservation]);

  const handleShowAlternativePaymentMethods = () => {
    onDismiss();
    ref?.current?.show();
  };

  return (
    <>
      {alternativePaymentMethods?.length === 0 ? (
        <PrimaryButton
          primaryLabel={t(primaryLabel)}
          onPress={() => handleSubmitButton('smart')}
          isLoading={!!loadingPaymentMethod || isSubmittingReservation}
          isDisabled={!!loadingPaymentMethod || isSubmittingReservation}
        />
      ) : (
        <ButtonPair
          primaryLabel={t('Pay now')}
          secondaryLabel={t('Other options')}
          onPrimaryPress={() => handleSubmitButton('smart')}
          horizontal
          onSecondaryPress={handleShowAlternativePaymentMethods}
          isLoading={!!loadingPaymentMethod || isSubmittingReservation}
          isPrimaryDisabled={!!loadingPaymentMethod || isSubmittingReservation}
          isSecondaryDisabled={!!loadingPaymentMethod || isSubmittingReservation}
        />
      )}
      <ReservationErrorSheet ref={errorSheetRef} onDismiss={() => handleSubmitButton(selectedPaymentMethod)} />
      <ReservationProductsUpdatedSheet visible={isProductsUpdated} onDismiss={clearProductsUpdated} />
      <ReservationOlympiacosAccessSheet ref={olympiacosAccessSheetRef} />
      <ReservationMinimumViolationSheet ref={violationSheetRef} messages={violationMessages} />
      <BottomSheet ref={ref} title={t('Book now & pay later')}>
        <Spacer spacing={24} />
        <Text style={styles.subtitle}>{t('Payment should be completed before your reservation expires.')}</Text>
        <Spacer spacing={24} />
        <PrimaryButton
          primaryLabel={t('Pay now')}
          onPress={() => handlePressSubmit('smart')}
          isLoading={isSubmittingReservation && loadingPaymentMethod === 'smart'}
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
                isLoading={isSubmittingReservation && loadingPaymentMethod === method.name}
              />
            </React.Fragment>
          );
        })}
      </BottomSheet>
    </>
  );
};

const styles = StyleSheet.create({
  subtitle: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
  },
});

export default ReservationPaymentMethods;
