import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';

import { useReservationStore } from '@store';

import type { PickListOption, ReservationFormValues, TicketPersonFormField } from '../../types/reservation';

const NATIONALITY_MAP = 'Nationality';
const TYPE_OF_CERT_MAP = 'TypeOfCertificate';
const CERT_NUMBER_MAP = 'CertificationNumber';
const GREEK_NATIONALITY_VALUE = '1';
const OTHER_NATIONALITY_VALUE = '2';
const GREEK_CERT_OPTION_VALUES = new Set(['5']);      // AMKA only
const OTHER_CERT_OPTION_VALUES = new Set(['4', '2']); // Άδεια παραμονής, Διαβατήριο

export function useNationalityCertPattern(ticketPersonFormFields: TicketPersonFormField[]) {
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const setTicketPersonField = useReservationStore((state) => state.setTicketPersonField);
  const { setValue, clearErrors, formState } = useFormContext<ReservationFormValues>();

  const sortedFields = useMemo(
    () => [...ticketPersonFormFields].sort((a, b) => a.sortOrder - b.sortOrder),
    [ticketPersonFormFields],
  );

  const hasNationalityCertPattern = useMemo(() => {
    const maps = new Set(sortedFields.map((f) => f.ticketPersonMap));
    return maps.has(NATIONALITY_MAP) && maps.has(TYPE_OF_CERT_MAP) && maps.has(CERT_NUMBER_MAP);
  }, [sortedFields]);

  const nationalityField = useMemo(
    () =>
      hasNationalityCertPattern
        ? (sortedFields.find((f) => f.ticketPersonMap === NATIONALITY_MAP) ?? null)
        : null,
    [hasNationalityCertPattern, sortedFields],
  );

  // Move TypeOfCertificate and CertificationNumber to appear right after Nationality
  const displayFields = useMemo(() => {
    if (!hasNationalityCertPattern) return sortedFields;
    const certMaps = new Set([TYPE_OF_CERT_MAP, CERT_NUMBER_MAP]);
    const certFields = sortedFields.filter((f) => certMaps.has(f.ticketPersonMap ?? ''));
    const otherFields = sortedFields.filter((f) => !certMaps.has(f.ticketPersonMap ?? ''));
    const nationalityIndex = otherFields.findIndex((f) => f.ticketPersonMap === NATIONALITY_MAP);
    if (nationalityIndex === -1) return sortedFields;
    return [
      ...otherFields.slice(0, nationalityIndex + 1),
      ...certFields,
      ...otherFields.slice(nationalityIndex + 1),
    ];
  }, [hasNationalityCertPattern, sortedFields]);

  /** Returns filtered options for the TypeOfCertificate dropdown based on the ticket's selected nationality. */
  const getCertOptions = (ticketId: string, field: TicketPersonFormField): PickListOption[] => {
    const options = [...field.pickListOptions].sort((a, b) => a.sortOrder - b.sortOrder);
    if (!hasNationalityCertPattern || field.ticketPersonMap !== TYPE_OF_CERT_MAP || !nationalityField) {
      return options;
    }
    const nationalityValue = ticketPersonData[ticketId]?.[nationalityField.dynamicAttributeId] as string | undefined;
    if (nationalityValue === GREEK_NATIONALITY_VALUE) {
      return options.filter((o) => GREEK_CERT_OPTION_VALUES.has(o.optionValue));
    }
    if (nationalityValue === OTHER_NATIONALITY_VALUE) {
      return options.filter((o) => OTHER_CERT_OPTION_VALUES.has(o.optionValue));
    }
    return [];
  };

  /** Returns true when the TypeOfCertificate / CertificationNumber field should be hidden (no nationality selected yet). */
  const shouldHideCertField = (ticketId: string, field: TicketPersonFormField): boolean => {
    if (
      !hasNationalityCertPattern ||
      !nationalityField ||
      (field.ticketPersonMap !== TYPE_OF_CERT_MAP && field.ticketPersonMap !== CERT_NUMBER_MAP)
    ) {
      return false;
    }
    return !ticketPersonData[ticketId]?.[nationalityField.dynamicAttributeId];
  };

  /** Clears TypeOfCertificate and CertificationNumber when nationality changes (both Zustand and RHF). */
  const onNationalityChange = (ticketId: string, newNationalityValue: string) => {
    if (!hasNationalityCertPattern) return;
    const certTypeField = sortedFields.find((f) => f.ticketPersonMap === TYPE_OF_CERT_MAP);
    const certNumField = sortedFields.find((f) => f.ticketPersonMap === CERT_NUMBER_MAP);
    const shouldValidate = formState.isSubmitted;
    if (certTypeField) {
      const allOptions = [...certTypeField.pickListOptions].sort((a, b) => a.sortOrder - b.sortOrder);
      let filtered = allOptions;
      if (newNationalityValue === GREEK_NATIONALITY_VALUE) {
        filtered = allOptions.filter((o) => GREEK_CERT_OPTION_VALUES.has(o.optionValue));
      } else if (newNationalityValue === OTHER_NATIONALITY_VALUE) {
        filtered = allOptions.filter((o) => OTHER_CERT_OPTION_VALUES.has(o.optionValue));
      }
      const certTypeValue = filtered.length === 1 ? filtered[0].optionValue : '';
      setTicketPersonField(ticketId, certTypeField.dynamicAttributeId, certTypeValue);
      setValue(`ticketPersonData.${ticketId}.${certTypeField.dynamicAttributeId}` as any, certTypeValue, { shouldValidate });
    }
    if (certNumField) {
      setTicketPersonField(ticketId, certNumField.dynamicAttributeId, '');
      setValue(`ticketPersonData.${ticketId}.${certNumField.dynamicAttributeId}` as any, '', { shouldValidate: false });
      clearErrors(`ticketPersonData.${ticketId}.${certNumField.dynamicAttributeId}` as any);
    }
  };

  /** Clears CertificationNumber when TypeOfCertificate changes (both Zustand and RHF). */
  const onCertTypeChange = (ticketId: string) => {
    if (!hasNationalityCertPattern) return;
    const certNumField = sortedFields.find((f) => f.ticketPersonMap === CERT_NUMBER_MAP);
    if (certNumField) {
      setTicketPersonField(ticketId, certNumField.dynamicAttributeId, '');
      setValue(`ticketPersonData.${ticketId}.${certNumField.dynamicAttributeId}` as any, '', { shouldValidate: false });
      clearErrors(`ticketPersonData.${ticketId}.${certNumField.dynamicAttributeId}` as any);
    }
  };

  return {
    displayFields,
    getCertOptions,
    shouldHideCertField,
    onNationalityChange,
    onCertTypeChange,
  };
}
