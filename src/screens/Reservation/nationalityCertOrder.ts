import type { PickListOption, TicketPersonFormField } from '../../types/reservation';

export const NATIONALITY_MAP = 'Nationality';
export const TYPE_OF_CERT_MAP = 'TypeOfCertificate';
export const CERT_NUMBER_MAP = 'CertificationNumber';
export const GREEK_NATIONALITY_VALUE = '1';
export const OTHER_NATIONALITY_VALUE = '2';
export const GREEK_CERT_OPTION_VALUES = new Set(['5']); // AMKA only
export const OTHER_CERT_OPTION_VALUES = new Set(['4', '2']); // Άδεια παραμονής, Διαβατήριο

const CERT_MAPS = new Set([TYPE_OF_CERT_MAP, CERT_NUMBER_MAP]);

const bySortOrder = <T extends { sortOrder: number }>(items: T[]): T[] =>
  [...items].sort((a, b) => a.sortOrder - b.sortOrder);

/** True when Nationality, TypeOfCertificate and CertificationNumber are all present. */
export function hasNationalityCertPattern(fields: TicketPersonFormField[]): boolean {
  const maps = new Set(fields.map((f) => f.ticketPersonMap));
  return maps.has(NATIONALITY_MAP) && maps.has(TYPE_OF_CERT_MAP) && maps.has(CERT_NUMBER_MAP);
}

/**
 * Sorts the fields by sortOrder and, when the nationality pattern holds, moves
 * TypeOfCertificate and CertificationNumber right after Nationality.
 */
export function orderNationalityCertFields(fields: TicketPersonFormField[]): TicketPersonFormField[] {
  const sortedFields = bySortOrder(fields);
  if (!hasNationalityCertPattern(sortedFields)) return sortedFields;
  const certFields = sortedFields.filter((f) => CERT_MAPS.has(f.ticketPersonMap ?? ''));
  const otherFields = sortedFields.filter((f) => !CERT_MAPS.has(f.ticketPersonMap ?? ''));
  const nationalityIndex = otherFields.findIndex((f) => f.ticketPersonMap === NATIONALITY_MAP);
  if (nationalityIndex === -1) return sortedFields;
  return [...otherFields.slice(0, nationalityIndex + 1), ...certFields, ...otherFields.slice(nationalityIndex + 1)];
}

/**
 * Returns the TypeOfCertificate options, sorted by sortOrder, that the selected nationality allows:
 * every option without the pattern, none for a missing or unknown nationality.
 */
export function certOptionsForNationality(
  nationality: string | undefined,
  options: PickListOption[],
  hasPattern: boolean,
): PickListOption[] {
  const sorted = bySortOrder(options);
  if (!hasPattern) return sorted;
  if (nationality === GREEK_NATIONALITY_VALUE) {
    return sorted.filter((o) => GREEK_CERT_OPTION_VALUES.has(o.optionValue));
  }
  if (nationality === OTHER_NATIONALITY_VALUE) {
    return sorted.filter((o) => OTHER_CERT_OPTION_VALUES.has(o.optionValue));
  }
  return [];
}
