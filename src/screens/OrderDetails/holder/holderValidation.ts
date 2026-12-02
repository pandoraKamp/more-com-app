import type { HolderAttribute } from '../../../api/ticketHolder';
import type { TicketPersonFormField } from '../../../types/reservation';
import { DataTypeCode } from '../../Reservation/dataTypeCode';
import { TYPE_OF_CERT_MAP } from '../../Reservation/nationalityCertOrder';
import { toTicketPersonAttributes } from '../../Reservation/reservationPayloadUtils';
import { isValidAmka, validateTicketPersonField, type FieldErrors } from '../../Reservation/ticketPersonUtils';

// Error codes of the holder endpoints (shared contract with the web).
const ERROR_MISSING_REQUIRED = 31000;
const ERROR_INVALID_VALUE = 31001;
const ERROR_NOT_PENDING = 31002;
const ERROR_ALREADY_SUBMITTED = 31003;
const ERROR_TELLER_REJECTED = 31004;
// A recipient's holder route: the ticket is no longer shared with this account.
const ERROR_SHARE_GONE = 32001;
const HTTP_NOT_FOUND = 404;

const AMKA_MAP = 'Amka';

export type HolderValues = Record<string, string | boolean | null | undefined>;

export type HolderMessages = {
  required: string;
  invalidCertification: string;
  generic: string;
  fieldErrors: FieldErrors;
};

export type HolderSaveOutcome =
  | { kind: 'fields'; errors: Record<string, string> }
  | { kind: 'notFillable' }
  | { kind: 'generic' };

type HolderErrorBody = {
  errorCode?: number;
  message?: string;
  response?: { missingAttributeIds?: string[]; attributeId?: string; metadata?: Record<string, any> };
};

type HolderRequestError = {
  status?: number;
  data?: HolderErrorBody;
  response?: { status?: number; data?: HolderErrorBody };
};

/** A free ticket waives the fields the play marks as not required for free tickets. */
export function isWaived(field: TicketPersonFormField, ticketPrice: number): boolean {
  return ticketPrice === 0 && field.notRequiredForFreeTickets;
}

/** Mirrors the server's blank rule: whitespace or "-" is empty, a Phone needs digits, a checkbox must be ticked. */
export function isEmptyValue(field: TicketPersonFormField, value: HolderValues[string]): boolean {
  if (field.dataTypeCode === DataTypeCode.checkbox) return value !== true && value !== 'true';
  const text = String(value ?? '');
  if (field.ticketPersonMap === 'Phone') return !/\d/.test(text);
  const trimmed = text.trim();
  return trimmed === '' || trimmed === '-';
}

const isCertTypeWithoutOptions = (field: TicketPersonFormField) =>
  field.ticketPersonMap === TYPE_OF_CERT_MAP && field.pickListOptions.length === 0;

function formatError(
  field: TicketPersonFormField,
  value: string,
  certificateType: string | undefined,
  messages: HolderMessages,
): string | null {
  const error = validateTicketPersonField(field.ticketPersonMap, value, messages.fieldErrors, certificateType);
  if (error) return error;
  return field.ticketPersonMap === AMKA_MAP && !isValidAmka(value) ? messages.invalidCertification : null;
}

/**
 * Returns `{ attributeId: message }` for every invalid rendered field; empty when the form can be saved.
 * Each TypeOfCertificate in `fields` already carries only the options its nationality allows.
 */
export function validateHolder(
  fields: TicketPersonFormField[],
  values: HolderValues,
  ticketPrice: number,
  messages: HolderMessages,
): Record<string, string> {
  const certTypeField = fields.find((f) => f.ticketPersonMap === TYPE_OF_CERT_MAP);
  const certificateType = certTypeField ? String(values[certTypeField.dynamicAttributeId] ?? '') : undefined;
  const errors: Record<string, string> = {};
  for (const field of fields) {
    if (field.dataTypeCode === DataTypeCode.warningMessage || isWaived(field, ticketPrice)) continue;
    const id = field.dynamicAttributeId;
    const value = values[id];
    if (isEmptyValue(field, value)) {
      if (field.required) {
        errors[id] = isCertTypeWithoutOptions(field) ? messages.fieldErrors.nationalityNotSelected : messages.required;
      }
      continue;
    }
    // Trimmed first: the AMKA checksum wants exactly 11 digits, and the server trims too.
    const message = formatError(field, String(value).trim(), certificateType, messages);
    if (message) errors[id] = message;
  }
  return errors;
}

/** Builds the POST attributes: waived and blank fields are dropped, the rest is shaped like the Reservation payload. */
export function buildHolderAttributes(
  fields: TicketPersonFormField[],
  values: HolderValues | undefined,
  ticketPrice: number,
): HolderAttribute[] {
  const byId = new Map(fields.map((f) => [f.dynamicAttributeId, f]));
  const kept = Object.entries(values ?? {}).filter(([id, value]) => {
    const field = byId.get(id);
    return !field || !(isWaived(field, ticketPrice) || isEmptyValue(field, value));
  });
  return toTicketPersonAttributes(fields, Object.fromEntries(kept));
}

function fieldErrorsFor(
  body: HolderErrorBody | undefined,
  ticketId: number,
  messages: { required: string; generic: string },
  parseTellerMetadata: (metadata: Record<string, any> | undefined) => Record<number, Record<string, string>>,
): Record<string, string> {
  const response = body?.response;
  const errors: Record<string, string> = {};
  if (body?.errorCode === ERROR_MISSING_REQUIRED) {
    (response?.missingAttributeIds ?? []).forEach((id) => {
      errors[id] = messages.required;
    });
  } else if (body?.errorCode === ERROR_INVALID_VALUE && response?.attributeId) {
    errors[response.attributeId] = body.message || messages.generic;
  } else if (body?.errorCode === ERROR_TELLER_REJECTED) {
    return parseTellerMetadata(response?.metadata)[ticketId] ?? {};
  }
  return errors;
}

// Axios errors carry the answer in `error.response`; native HTTP client errors carry it on the error itself.
const errorBody = (error: unknown): HolderErrorBody | undefined => {
  const err = error as HolderRequestError | null | undefined;
  return err?.response?.data ?? err?.data;
};

/**
 * True when the ticket can no longer be filled in here: unknown (404), not pending (31002), already
 * submitted (31003), or no longer shared with the recipient (32001). The sheet then closes and the order reloads.
 */
export function isHolderNotFillable(error: unknown): boolean {
  const err = error as HolderRequestError | null | undefined;
  const code = errorBody(error)?.errorCode;
  return (
    (err?.response?.status ?? err?.status) === HTTP_NOT_FOUND ||
    code === ERROR_NOT_PENDING ||
    code === ERROR_ALREADY_SUBMITTED ||
    code === ERROR_SHARE_GONE
  );
}

/** Maps a failed save to the outcome the sheet shows. */
export function mapHolderSaveError(
  error: unknown,
  ticketId: number,
  messages: { required: string; generic: string },
  parseTellerMetadata: (metadata: Record<string, any> | undefined) => Record<number, Record<string, string>>,
): HolderSaveOutcome {
  if (isHolderNotFillable(error)) return { kind: 'notFillable' };
  const errors = fieldErrorsFor(errorBody(error), ticketId, messages, parseTellerMetadata);
  return Object.keys(errors).length > 0 ? { kind: 'fields', errors } : { kind: 'generic' };
}
