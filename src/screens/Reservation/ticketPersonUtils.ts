import {
  PRODUCER_ID_OLYMPIACOS,
  ReservationTicket,
  TicketPersonData,
  TicketPersonFormField,
} from '../../types/reservation';
import { DataTypeCode } from './dataTypeCode';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MEMBER_CARD_REGEX = /^[MK]\d{8}$/i;
const FINANCIAL_SUPPORT_COUPON_REGEX = /^G\d{8}$/i;
const SPORTS_CARD_REGEX = /^F\d{8}$/i;

/** The TypeOfCertificate picklist value that means the holder chose AMKA. */
export const AMKA_CERTIFICATE_VALUE = '5';

export type FieldErrors = {
  invalidEmail: string;
  invalidPhone: string;
  invalidAge: string;
  cardInvalid: string;
  codeInvalid: string;
  invalidCertification: string;
  nationalityNotSelected: string;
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
  producerId?: number,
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
      if (producerId !== PRODUCER_ID_OLYMPIACOS) return null;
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
export function needsUppercaseTransform(ticketPersonMap: string | null): boolean {
  return (
    ticketPersonMap === 'MemberCard' ||
    ticketPersonMap === 'FinancialSupportCoupon' ||
    ticketPersonMap === 'SportsCard'
  );
}

export function transformTicketPersonInput(ticketPersonMap: string | null, value: string): string {
  if (needsUppercaseTransform(ticketPersonMap)) {
    // toUpperCase() is a safety net for paste; autoCapitalize="characters" handles live typing
    // without triggering Samsung IME bugs. Replace visually identical Greek letters (Μ→M, Κ→K).
    return value.toUpperCase().replace(/Μ/g, 'M').replace(/Κ/g, 'K');
  }
  return value;
}

/**
 * Returns true when the field should eagerly show a validation error while the user is still typing.
 * Used for card/coupon fields (wrong prefix or too long) and AMKA (11 digits but fails algorithm).
 */
export function shouldEagerValidate(
  ticketPersonMap: string | null,
  value: string,
  certificateType?: string,
): boolean {
  switch (ticketPersonMap) {
    case 'MemberCard':
      return value.length > 0 && (value.length > 9 || !/^[MK]/i.test(value));
    case 'FinancialSupportCoupon':
      return value.length > 0 && (value.length > 9 || !/^G/i.test(value));
    case 'SportsCard':
      return value.length > 0 && (value.length > 9 || !/^F/i.test(value));
    case 'CertificationNumber':
      if (certificateType === AMKA_CERTIFICATE_VALUE) {
        return value.length === 11 && !isValidAmka(value);
      }
      return false;
    default:
      return false;
  }
}

// ─── Dynamic field visibility ────────────────────────────────────────────────

type VisibleWhenCondition = {
  gate?: string[];
  [key: string]: string[] | undefined;
};

type FieldContentJson = {
  visibleWhen?: VisibleWhenCondition;
};

/**
 * Returns false when the field's `content` declares a `visibleWhen` condition
 * that isn't satisfied for the given ticket. Returns true in all other cases
 * (including unparseable content, no condition, or a satisfied condition).
 *
 * Currently supported conditions:
 *   - `gate`: the ticket's seat section must be one of the listed values.
 */
export function isFieldVisible(field: TicketPersonFormField, ticket: ReservationTicket, isFreeOrder: boolean): boolean {
  if (field.notRequiredForFreeTickets && isFreeOrder) return false;
  if (!field.content) return true;

  let parsed: FieldContentJson;
  try {
    parsed = JSON.parse(field.content);
  } catch {
    return true; // non-JSON content (e.g. HTML warning messages) — always visible
  }

  const { visibleWhen } = parsed;
  if (!visibleWhen) return true;

  if (visibleWhen.gate) {
    // Gate is stored as e.g. "ΘΥΡΑ 3" in priceListItem.name.
    // Extract the numeric part and zero-pad to match values like "03".
    const match = ticket.priceListItem?.name?.match(/\d+/);
    const gateValue = match ? match[0].padStart(2, '0') : '';
    return visibleWhen.gate.includes(gateValue);
  }

  return true;
}

// ─── AMKA age cap (EVP-11021) ────────────────────────────────────────────────

const KIDS_TICKET_AGE_CAP = 16;

function extractAmkaDob(value: string, today: Date): Date | null {
  if (!/^\d{6}/.test(value)) return null;
  const day = parseInt(value.substring(0, 2), 10);
  const month = parseInt(value.substring(2, 4), 10);
  const yearTwoDigits = parseInt(value.substring(4, 6), 10);
  if (!day || !month || month < 1 || month > 12) return null;

  const build = (fullYear: number): Date | null => {
    const d = new Date(fullYear, month - 1, day);
    if (d.getFullYear() !== fullYear || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
    return d;
  };

  const twentyHundreds = build(2000 + yearTwoDigits);
  if (twentyHundreds && twentyHundreds.getTime() <= today.getTime()) return twentyHundreds;
  return build(1900 + yearTwoDigits);
}

/** Returns true if the AMKA holder is strictly younger than 16 years old relative to `today`. */
export function isAmkaHolderMinor(amka: string, today: Date): boolean {
  const dob = extractAmkaDob(amka, today);
  if (!dob) return false;
  const ageCap = new Date(dob.getFullYear() + KIDS_TICKET_AGE_CAP, dob.getMonth(), dob.getDate());
  return today.getTime() < ageCap.getTime();
}

// ─── AMKA cross-ticket validation (EVP-11038 + EVP-11021) ───────────────────

export type AmkaValidationError = {
  ticketId: string;
  attributeId: string;
  message: string;
};

/**
 * Validates AMKA values across all tickets:
 * - Duplicate AMKAs within the same order (EVP-11038)
 * - AMKA holder not a minor for kids-ticket discounts (EVP-11021)
 *
 * Returns an array of errors. Empty means valid.
 */
export function collectAmkaErrors(
  tickets: ReservationTicket[],
  ticketPersonData: Record<string, Record<string, string | boolean>>,
  ticketPersonFormFields: TicketPersonFormField[],
  messages: { amkaNotMinor: string; amkaDuplicate: string },
): AmkaValidationError[] {
  const typeOfCertField = ticketPersonFormFields.find((f) => f.ticketPersonMap === 'TypeOfCertificate');
  const certNumberField = ticketPersonFormFields.find((f) => f.ticketPersonMap === 'CertificationNumber');
  const amkaField = ticketPersonFormFields.find((f) => f.ticketPersonMap === 'Amka');

  const today = new Date();
  const amkaEntries: Array<{ ticketId: string; attributeId: string; value: string }> = [];
  const errors: AmkaValidationError[] = [];

  for (const ticket of tickets) {
    const ticketId = String(ticket.id);

    if (typeOfCertField && certNumberField) {
      const certType = ticketPersonData[ticketId]?.[typeOfCertField.dynamicAttributeId] as string | undefined;
      const certNumber = ticketPersonData[ticketId]?.[certNumberField.dynamicAttributeId] as string | undefined;

      if (certType === AMKA_CERTIFICATE_VALUE && certNumber) {
        const trimmed = certNumber.trim();
        if (isValidAmka(trimmed)) {
          amkaEntries.push({ ticketId, attributeId: certNumberField.dynamicAttributeId, value: trimmed });
          if (ticket.discount?.isKidsTicket && !isAmkaHolderMinor(trimmed, today)) {
            errors.push({ ticketId, attributeId: certNumberField.dynamicAttributeId, message: messages.amkaNotMinor });
          }
        }
      }
    }

    if (amkaField) {
      const amkaValue = ticketPersonData[ticketId]?.[amkaField.dynamicAttributeId] as string | undefined;
      if (amkaValue) {
        const trimmed = amkaValue.trim();
        if (isValidAmka(trimmed)) {
          amkaEntries.push({ ticketId, attributeId: amkaField.dynamicAttributeId, value: trimmed });
          if (ticket.discount?.isKidsTicket && !isAmkaHolderMinor(trimmed, today)) {
            errors.push({ ticketId, attributeId: amkaField.dynamicAttributeId, message: messages.amkaNotMinor });
          }
        }
      }
    }
  }

  // Deduplicate: mark each entry that shares a value with another
  const seenCount = new Map<string, number>();
  for (const entry of amkaEntries) {
    seenCount.set(entry.value, (seenCount.get(entry.value) ?? 0) + 1);
  }
  for (const entry of amkaEntries) {
    if ((seenCount.get(entry.value) ?? 0) > 1) {
      const alreadyErrored = errors.some((e) => e.ticketId === entry.ticketId && e.attributeId === entry.attributeId);
      if (!alreadyErrored) {
        errors.push({ ticketId: entry.ticketId, attributeId: entry.attributeId, message: messages.amkaDuplicate });
      }
    }
  }

  return errors;
}

// ─── Olympiacos SportsCard waiver ───────────────────────────────────────────

/**
 * Returns the holder's AMKA for a ticket: the dedicated Amka field, or
 * CertificationNumber when the certificate type is AMKA. Null otherwise.
 */
function getHolderAmka(
  ticketId: string,
  ticketPersonFormFields: TicketPersonFormField[],
  ticketPersonData: TicketPersonData,
): string | null {
  const values = ticketPersonData[ticketId as any];
  if (!values) return null;

  const amkaField = ticketPersonFormFields.find((f) => f.ticketPersonMap === 'Amka');
  if (amkaField) {
    const v = values[amkaField.dynamicAttributeId] as string | undefined;
    if (v && v.trim()) return v.trim();
  }

  const certTypeField = ticketPersonFormFields.find((f) => f.ticketPersonMap === 'TypeOfCertificate');
  const certNumberField = ticketPersonFormFields.find((f) => f.ticketPersonMap === 'CertificationNumber');
  if (!certTypeField || !certNumberField) return null;
  if (values[certTypeField.dynamicAttributeId] !== AMKA_CERTIFICATE_VALUE) return null;

  const certNumber = values[certNumberField.dynamicAttributeId] as string | undefined;
  return certNumber && certNumber.trim() ? certNumber.trim() : null;
}

/**
 * Olympiacos only: holders under 16 do not have to present a SportsCard.
 * The field is hidden and its requiredness waived — matching the server-side
 * OlympiacosTicketHolderValidator.UnderageFancardAgeLimit logic.
 */
export function isOlympiacosSportscardWaived(
  ticketId: string,
  ticketPersonFormFields: TicketPersonFormField[],
  ticketPersonData: TicketPersonData,
  isOlympiacosEvent: boolean,
  today: Date = new Date(),
): boolean {
  if (!isOlympiacosEvent) return false;
  const amka = getHolderAmka(ticketId, ticketPersonFormFields, ticketPersonData);
  if (!amka || !isValidAmka(amka)) return false;
  return isAmkaHolderMinor(amka, today);
}

export const KOK_AGE_CONDITIONAL_MAPS = new Set(['TypeOfCertificate', 'CertificationNumber', 'SportsCard']);

export function isKokAgeEligible(
  ticketId: number | string,
  ticketPersonData: TicketPersonData,
  kokAgeFieldId: string | undefined,
): boolean {
  if (!kokAgeFieldId) return false;
  const rawAge = ticketPersonData[ticketId as number]?.[kokAgeFieldId];
  const age = rawAge ? parseInt(rawAge, 10) : NaN;
  return !isNaN(age) && age >= 14;
}

// Returns true when all required fields for a single ticket are filled,
// respecting the KOK age-gate (conditional fields are skipped when age < 14).
// Pass kokAgeFieldId (from getKokAgeFieldId) — undefined means not a KOK event.
export function isTicketPersonComplete(
  ticket: ReservationTicket,
  ticketPersonFormFields: TicketPersonFormField[],
  ticketPersonData: TicketPersonData,
  isKokEvent?: boolean,
  kokAgeFieldId?: string | undefined,
  isOlympiacosEvent?: boolean,
  isFreeOrder: boolean,
): boolean {
  const ticketId = ticket.id;
  const ticketIdStr = String(ticketId);
  const ageEligible = kokAgeFieldId ? isKokAgeEligible(ticketId, ticketPersonData, kokAgeFieldId) : true;
  const sportscardWaived = isOlympiacosSportscardWaived(
    ticketIdStr,
    ticketPersonFormFields,
    ticketPersonData,
    !!isOlympiacosEvent,
  );
  for (const field of ticketPersonFormFields) {
    if (!field.required) continue;
    if (field.dataTypeCode === DataTypeCode.warningMessage) continue;
    if (!isFieldVisible(field, ticket, isFreeOrder)) continue;
    if (isKokEvent && field.ticketPersonMap && KOK_AGE_CONDITIONAL_MAPS.has(field.ticketPersonMap) && !ageEligible)
      continue;
    if ((isFreeOrder || sportscardWaived) && field.ticketPersonMap === 'SportsCard') continue;

    const value = ticketPersonData[ticketId]?.[field.dynamicAttributeId];
    if (field.dataTypeCode === DataTypeCode.checkbox) {
      if (!value) return false;
    } else {
      if (!value) return false;
    }
  }

  return true;
}
