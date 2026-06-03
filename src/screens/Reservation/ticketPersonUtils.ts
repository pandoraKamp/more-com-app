import { TicketPersonData, TicketPersonFormField } from '../../types/reservation';
import { DataTypeCode } from './TicketFormField';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MEMBER_CARD_REGEX = /^[MK]\d{8}$/;
const FINANCIAL_SUPPORT_COUPON_REGEX = /^G\d{8}$/;
const SPORTS_CARD_REGEX = /^F\d{8}$/;

/** The TypeOfCertificate picklist value that means the holder chose AMKA. */
export const AMKA_CERTIFICATE_VALUE = '5';

type FieldErrors = {
  invalidEmail: string;
  invalidPhone: string;
  invalidAge: string;
  cardInvalid: string;
  codeInvalid: string;
  invalidCertification: string;
};

/**
 * Validates an AMKA number (Greek Social Security Number).
 * Must be exactly 11 digits, non-zero, and pass the Luhn-variant checksum.
 */
export function isValidAmka(value: string): boolean {
  if (!/^\d{11}$/.test(value) || value === '00000000000') return false;
  let sum = 0;
  for (let i = 1; i <= value.length; i++) {
    let digit = parseInt(value.charAt(i - 1), 10);
    if (i % 2 === 0) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/**
 * Returns a validation error message for the given ticketPersonMap field, or null if valid.
 * Pass an empty value to skip format validation (required check is handled separately).
 *
 * For `CertificationNumber`, pass `certificateType` (the current value of the sibling
 * `TypeOfCertificate` field) — AMKA validation only runs when the type is "5".
 */
export function validateTicketPersonField(
  ticketPersonMap: string | null,
  value: string,
  errors: FieldErrors,
  certificateType?: string,
): string | null {
  if (!value) return null;

  switch (ticketPersonMap) {
    case 'Email':
      return EMAIL_REGEX.test(value) ? null : errors.invalidEmail;

    case 'Phone': {
      // Value is stored as digits only (country code is stored separately)
      return /^\d{6,15}$/.test(value) ? null : errors.invalidPhone;
    }

    case 'Age': {
      const age = Number(value);
      return Number.isInteger(age) && age >= 1 && age <= 100 ? null : errors.invalidAge;
    }

    case 'MemberCard':
      return MEMBER_CARD_REGEX.test(value) ? null : errors.cardInvalid;

    case 'FinancialSupportCoupon':
      return FINANCIAL_SUPPORT_COUPON_REGEX.test(value) ? null : errors.codeInvalid;

    case 'SportsCard':
      return SPORTS_CARD_REGEX.test(value) ? null : errors.cardInvalid;

    case 'CertificationNumber':
      // Only run AMKA checksum when the user selected AMKA as their certificate type
      if (certificateType === AMKA_CERTIFICATE_VALUE) {
        return isValidAmka(value) ? null : errors.invalidCertification;
      }
      return null;

    default:
      return null;
  }
}

/**
 * Transforms user input for fields that require normalization (e.g. card fields to uppercase).
 */
export function transformTicketPersonInput(ticketPersonMap: string | null, value: string): string {
  switch (ticketPersonMap) {
    case 'MemberCard':
    case 'FinancialSupportCoupon':
    case 'SportsCard':
      // Uppercase and replace visually identical Greek letters (Μ→M, Κ→K)
      return value.toUpperCase().replace(/Μ/g, 'M').replace(/Κ/g, 'K');
    default:
      return value;
  }
}

/**
 * Returns true when the field should eagerly show a validation error while the user is still typing.
 * Used for card/coupon fields where the format is immediately knowable from the prefix.
 */
export function shouldEagerValidate(ticketPersonMap: string | null, value: string): boolean {
  switch (ticketPersonMap) {
    case 'MemberCard':
      return value.length > 0 && (value.length > 9 || !/^[MK]/.test(value));
    case 'FinancialSupportCoupon':
      return value.length > 0 && (value.length > 9 || !/^G/.test(value));
    case 'SportsCard':
      return value.length > 0 && (value.length > 9 || !/^F/.test(value));
    default:
      return false;
  }
}

export const KOK_AGE_CONDITIONAL_MAPS = new Set(['TypeOfCertificate', 'CertificationNumber', 'SportsCard']);

export function isKokAgeEligible(
  ticketId: number | string,
  ticketPersonData: TicketPersonData,
  kokAgeFieldId: string | undefined,
): boolean {
  if (!kokAgeFieldId) return false;
  const rawAge = ticketPersonData[ticketId]?.[kokAgeFieldId];
  const age = rawAge ? parseInt(rawAge, 10) : NaN;
  return !isNaN(age) && age >= 14;
}

// Returns true when all required fields for a single ticket are filled,
// respecting the KOK age-gate (conditional fields are skipped when age < 14).
// Pass kokAgeFieldId (from getKokAgeFieldId) — undefined means not a KOK event.
export function isTicketPersonComplete(
  ticketId: number,
  ticketPersonFormFields: TicketPersonFormField[],
  ticketPersonData: TicketPersonData,
  isKokEvent?: boolean,
  kokAgeFieldId?: string | undefined,
): boolean {
  const ageEligible = kokAgeFieldId ? isKokAgeEligible(ticketId, ticketPersonData, kokAgeFieldId) : true;
  console.log(ticketPersonData, ticketPersonFormFields);
  for (const field of ticketPersonFormFields) {
    if (!field.required) continue;
    if (field.dataTypeCode === DataTypeCode.warningMessage) continue;
    if (isKokEvent && field.ticketPersonMap && KOK_AGE_CONDITIONAL_MAPS.has(field.ticketPersonMap) && !ageEligible)
      continue;

    const value = ticketPersonData[ticketId]?.[field.dynamicAttributeId];
    if (field.dataTypeCode === DataTypeCode.checkbox) {
      if (!value) return false;
    } else {
      if (!value) return false;
    }
  }

  return true;
}
