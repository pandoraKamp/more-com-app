import { useCallback, useEffect, useRef } from 'react';
import { ScrollView } from 'react-native';
import { useFormContext } from 'react-hook-form';

import { useReservationFieldContext } from './ReservationFieldContext';

import type { ReservationFormValues } from '../../types/reservation';

const ORDERED_FIELDS = [
  'firstName',
  'lastName',
  'email',
  'countryCode',
  'phonenumber',
  'ticketPersonData',
  'shippingStreet',
  'shippingNumber',
  'shippingPostcode',
  'shippingArea',
  'shippingCity',
  'billing.vatNumber',
  'billing.companyName',
  'billing.business',
  'billing.taxOffice',
  'billing.address',
  'billing.city',
  'billing.postalCode',
  'billing.country',
  'merchantTerms',
  'acceptedToS',
] as const;

type OrderedField = (typeof ORDERED_FIELDS)[number];

function hasError(errors: any, field: OrderedField): boolean {
  const parts = field.split('.');
  let current = errors;
  for (const part of parts) {
    if (!current?.[part]) return false;
    current = current[part];
  }
  return true;
}

type UseScrollToFirstErrorReturn = {
  scrollViewRef: React.RefObject<ScrollView | null>;
  ticketInfoRef: React.RefObject<any>;
  scrollToFirstError: () => void;
};

export function useScrollToFirstError(): UseScrollToFirstErrorReturn {
  const scrollViewRef = useRef<ScrollView>(null);
  const ticketInfoRef = useRef<any>(null);
  const { getFieldRef } = useReservationFieldContext();
  const { formState } = useFormContext<ReservationFormValues>();
  const errorsRef = useRef(formState.errors);
  useEffect(() => { errorsRef.current = formState.errors; }, [formState.errors]);

  const scrollToField = useCallback((fieldName: string) => {
    const fieldRef = getFieldRef(fieldName);
    if (!fieldRef?.current || !scrollViewRef.current) return;
    fieldRef.current.measureLayout(
      scrollViewRef.current as any,
      (_x, y) => {
        scrollViewRef.current?.scrollTo({ y: Math.max(0, y - 24), animated: true });
      },
      () => {},
    );
  }, [getFieldRef]);

  const scrollToFirstError = useCallback(() => {
    const errors = errorsRef.current;
    const firstErrorField = ORDERED_FIELDS.find((f) => hasError(errors, f));
    if (!firstErrorField) return;

    // Always expand all ticket accordions with errors, regardless of first error field
    const firstTicketErrorField = hasError(errors, 'ticketPersonData')
      ? ticketInfoRef.current?.expandToFirstError(errors) ?? null
      : null;

    if (firstErrorField === 'ticketPersonData') {
      if (firstTicketErrorField) {
        // Delay to allow the accordion to expand and lay out before measuring
        setTimeout(() => scrollToField(firstTicketErrorField), 300);
      }
      return;
    }

    scrollToField(firstErrorField);
  }, [scrollToField]);

  return { scrollViewRef, ticketInfoRef, scrollToFirstError };
}
