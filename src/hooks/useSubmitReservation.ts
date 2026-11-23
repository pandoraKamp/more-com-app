import { useCallback, useState } from 'react';
import { useT } from '@transifex/react';
import { StackActions, useNavigation } from '@react-navigation/native';

import { finalizeReservation, getReservation } from '../api/reservation';
import { useReservationStore } from '../store/useReservationStore';
import { mapReservationProducts } from '../mappings/getReservation';

import { RESERVATION_ROUTES } from '../constants/routes';
import type { FinalizePayload } from '../types/reservation';

export const FinalizeErrorCode = {
  // 10xxx - ticket person field validation (per-field errors in perFieldErrors)
  TicketPersonValidationError: 10000,
  // 20xxx - request/contact
  EmptyRequest: 20000,
  MissingContactInfo: 20001,
  // 30xxx - ticket holder
  MissingTicketHolderInformation: 30000,
  InvalidTicketHolderInformation: 30001,
  // 40xxx - products
  ProductNotFound: 40000,
  ProductOptionNotFound: 40001,
  ProductQuantityInvalid: 40002,
  ProductShippingNotProvided: 40003,
  ProductShippingNotAvailable: 40004,
  ProductCannotBeShipped: 40005,
  UnableToAddProductToTransaction: 40006,
  ProductMinimumQuantityNotMet: 40007,
  // 50xxx - donation
  InvalidDonationAmount: 50000,
  // split order
  IncludesRenewedTickets: 406,
  IncludesCancelledTickets: 408,
  // Olympiacos
  OlympiacosAccessDenied: 70001,
} as const;

// Per-field reason codes from errorCode 10000
const TicketPersonReasonCode = {
  MissingRequired: 1,
  InvalidFormat: 2,
  Duplicate: 3,
  AlreadyExists: 4,
  InvalidCard: 5,
  CertificateMissingMembership: 6,
  AmkaAlreadyUsed: 7,
  AmkaNotMinorForKidsTicket: 8,
  // Olympiacos-specific
  MissingFinancialSupportCoupon: 101,
  DuplicateFinancialSupportCoupon: 102,
  FinancialSupportCouponNotFound: 103,
  FinancialSupportCouponAlreadyUsed: 104,
  MissingMemberCard: 105,
  DuplicateMemberCard: 106,
  MemberCardNotFound: 107,
  MemberCardAlreadyUsed: 108,
  // athletic-events
  MissingFancard: 109,
  FancardNotFound: 110,
  FancardAlreadyUsed: 111,
  DuplicateFancard: 112,
  IssuedFancardNotFound: 401,
  IssuedFancardAlreadyUsed: 403,
  // KOK-specific
  KOKMissingFancard: 201,
  KOKMissingIdentity: 202,
  KOKMissingGameId: 203,
  KOKInvalidFancard: 204,
  KOKInvalidNationality: 205,
  KOKInvalidIdentity: 206,
  KOKInvalidAge: 207,
  KOKFancardAlreadyUsed: 208,
  KOKFancardBlacklisted: 209,
  KOKFancardExpired: 210,
  KOKEventExpired: 211,
  KOKEventDoesntExist: 212,
  KOKUseOtherMethod: 213,
} as const;

// ticketId → attributeId → error message
export type PerFieldErrors = Record<number, Record<string, string>>;

export interface FinalizeError {
  message: string;
  errorCode?: number;
  errorTickets?: number[];
  perFieldErrors?: PerFieldErrors;
  /** Populated only for errorCode 40007 — raw metadata from the server response for building the violation modal. */
  minimumViolationMetadata?: Record<string, any>;
}

export const PRODUCT_ERROR_CODES = new Set([
  FinalizeErrorCode.ProductNotFound,
  FinalizeErrorCode.ProductOptionNotFound,
  FinalizeErrorCode.ProductQuantityInvalid,
  FinalizeErrorCode.ProductShippingNotProvided,
  FinalizeErrorCode.ProductShippingNotAvailable,
  FinalizeErrorCode.ProductCannotBeShipped,
  FinalizeErrorCode.UnableToAddProductToTransaction,
]);

interface UseSubmitReservationResult {
  submitReservation: (payload: FinalizePayload) => Promise<FinalizeError | null>;
  isSubmitting: boolean;
  error: FinalizeError | null;
  clearError: () => void;
  isProductsUpdated: boolean;
  clearProductsUpdated: () => void;
}

const getTicketPersonReasonMessage = (reasonCode: number, t: (s: string) => string): string => {
  switch (reasonCode) {
    case TicketPersonReasonCode.MissingRequired:
      return t('This field is required');
    case TicketPersonReasonCode.InvalidFormat:
      return t('Invalid card');
    case TicketPersonReasonCode.Duplicate:
      return t('Duplicate loyalty card');
    case TicketPersonReasonCode.AlreadyExists:
      return t('Already purchased with this fan card');
    case TicketPersonReasonCode.InvalidCard:
      return t('Invalid card');
    case TicketPersonReasonCode.CertificateMissingMembership:
      return t('Certificate missing membership');
    case TicketPersonReasonCode.AmkaAlreadyUsed:
      return t('AMKA already used');
    case TicketPersonReasonCode.AmkaNotMinorForKidsTicket:
      return t('AMKA does not belong to a minor');
    case TicketPersonReasonCode.MissingFinancialSupportCoupon:
      return t('This field is required');
    case TicketPersonReasonCode.FinancialSupportCouponNotFound:
      return t('Invalid code');
    case TicketPersonReasonCode.DuplicateFinancialSupportCoupon:
      return t('Voucher can only be used for one ticket');
    case TicketPersonReasonCode.FinancialSupportCouponAlreadyUsed:
      return t('Code already used');
    case TicketPersonReasonCode.MissingMemberCard:
      return t('This field is required');
    case TicketPersonReasonCode.MemberCardNotFound:
      return t('Invalid card');
    case TicketPersonReasonCode.IssuedFancardNotFound:
      return t('The card is invalid.');
    case TicketPersonReasonCode.IssuedFancardAlreadyUsed:
      return t('The card can only be used once per match.');
    case TicketPersonReasonCode.MemberCardAlreadyUsed:
      return t('Card has exceeded its limit');
    case TicketPersonReasonCode.DuplicateMemberCard:
      return t('Duplicate loyalty card');
    case TicketPersonReasonCode.MissingFancard:
      return t('Sports card is required');
    case TicketPersonReasonCode.FancardNotFound:
      return t('Invalid card');
    case TicketPersonReasonCode.FancardAlreadyUsed:
      return t('Card has exceeded its limit');
    case TicketPersonReasonCode.DuplicateFancard:
      return t('This card can only be used for one ticket per event');
    case TicketPersonReasonCode.KOKInvalidFancard:
      return t('Invalid KOK sports card');
    case TicketPersonReasonCode.KOKFancardAlreadyUsed:
      return t('KOK sports card already used');
    case TicketPersonReasonCode.KOKInvalidNationality:
      return t('Invalid nationality');
    case TicketPersonReasonCode.KOKMissingFancard:
      return t('Sports card is required');
    case TicketPersonReasonCode.KOKMissingIdentity:
      return t('Identity document is required');
    case TicketPersonReasonCode.KOKMissingGameId:
      return t('Game ID is required');
    case TicketPersonReasonCode.KOKInvalidIdentity:
      return t('Invalid identity document');
    case TicketPersonReasonCode.KOKInvalidAge:
      return t('Invalid age');
    case TicketPersonReasonCode.KOKFancardBlacklisted:
      return t('Fan card is blacklisted');
    case TicketPersonReasonCode.KOKFancardExpired:
      return t('Fan card has expired');
    case TicketPersonReasonCode.KOKEventExpired:
      return t('The match has expired');
    case TicketPersonReasonCode.KOKEventDoesntExist:
      return t('This event does not exist');
    case TicketPersonReasonCode.KOKUseOtherMethod:
      return t('Please use another payment method');
    default:
      return t('Something went wrong');
  }
};

export const parsePerFieldErrors = (
  metadata: Record<string, any> | undefined,
  t: (s: string) => string,
): PerFieldErrors => {
  const result: PerFieldErrors = {};
  const ticketsData = metadata?.Tickets?.Ticket;
  if (!ticketsData) return result;

  const ticketArray = Array.isArray(ticketsData) ? ticketsData : [ticketsData];

  for (const ticket of ticketArray) {
    const ticketId = parseInt(ticket['@id']);
    if (isNaN(ticketId)) continue;

    const fields = ticket.Field;
    if (!fields) continue;

    const fieldArray = Array.isArray(fields) ? fields : [fields];
    result[ticketId] = {};

    for (const field of fieldArray) {
      const attributeId: string | undefined = field['@attributeid'];
      if (!attributeId) continue;
      const reasonCode = parseInt(field['@reason']);
      result[ticketId][attributeId] = getTicketPersonReasonMessage(isNaN(reasonCode) ? 0 : reasonCode, t);
    }
  }

  return result;
};

export const useSubmitReservation = (onSuccess: () => void): UseSubmitReservationResult => {
  const t = useT();
  const reservationId = useReservationStore((s) => s.reservationId ?? s.reservationData?.reservationId);
  const isKokEvent = useReservationStore((s) => s.isKokEvent);
  const setPaymentUrl = useReservationStore((s) => s.setPaymentUrl);
  const reconcileProducts = useReservationStore((s) => s.reconcileProducts);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<FinalizeError | null>(null);
  const [isProductsUpdated, setIsProductsUpdated] = useState(false);
  const navigation = useNavigation();

  const submitReservation = useCallback(
    async (payload: FinalizePayload): Promise<FinalizeError | null> => {
      if (!reservationId) return null;
      setIsSubmitting(true);
      setError(null);
      try {
        const result = await finalizeReservation(reservationId, payload);
        const paymentUrl = result?.paymentUrl;
        if (!paymentUrl) {
          const finalizeError: FinalizeError = { message: t('Something went wrong') };
          setError(finalizeError);
          return finalizeError;
        }
        onSuccess();
        setPaymentUrl(paymentUrl);
        navigation.dispatch(StackActions.push(RESERVATION_ROUTES.SMART_CHECKOUT, { checkoutUrl: paymentUrl }));
        return null;
      } catch (err: any) {
        // axios errors: err.response.data; native HTTP client errors: err.data
        const response = err?.response?.data ?? err?.data;
        const errorCode: number | undefined = response?.errorCode;
        const errorTickets: number[] | undefined = response?.response?.errorTickets;
        const metadata: Record<string, any> | undefined = response?.response?.metadata ?? response?.metadata;

        let finalizeError: FinalizeError;
        if (errorCode === FinalizeErrorCode.TicketPersonValidationError) {
          const perFieldErrors = parsePerFieldErrors(metadata, t);
          const message = response?.message ?? t('Something went wrong');
          finalizeError = { message, errorCode, errorTickets, perFieldErrors };
        } else if (errorCode && PRODUCT_ERROR_CODES.has(errorCode as any)) {
          // Refetch and reconcile products, then surface the "updated" flag
          try {
            const fresh = await getReservation(reservationId!);
            const freshProducts = mapReservationProducts(
              (fresh as any).data?.products ?? (fresh as any).data?.Products ?? [],
            );
            reconcileProducts(freshProducts);
          } catch {
            // best-effort — proceed to show the sheet regardless
          }
          setIsProductsUpdated(true);
          const message = response?.message ?? t('Something went wrong');
          finalizeError = { message, errorCode, errorTickets };
        } else if (errorCode === FinalizeErrorCode.ProductMinimumQuantityNotMet) {
          // 40007: do NOT refetch — show the violation modal directly (spec §9.4)
          const message = response?.message ?? t('Something went wrong');
          const minimumViolationMetadata = response?.response?.metadata ?? response?.metadata;
          finalizeError = { message, errorCode, errorTickets, minimumViolationMetadata };
        } else if (errorCode) {
          const message = response?.message ?? t('Something went wrong');
          finalizeError = { message, errorCode, errorTickets };
        } else {
          const message =
            (typeof response === 'string' ? response : response?.message) ?? err?.message ?? t('Something went wrong');
          finalizeError = { message };
        }
        setError(finalizeError);
        return finalizeError;
      } finally {
        setIsSubmitting(false);
      }
    },
    [reservationId, isKokEvent, t, setPaymentUrl, navigation],
  );

  const clearError = useCallback(() => setError(null), []);
  const clearProductsUpdated = useCallback(() => setIsProductsUpdated(false), []);

  return { submitReservation, isSubmitting, error, clearError, isProductsUpdated, clearProductsUpdated };
};
