import { useMemo } from 'react';
import { useFormContext } from 'react-hook-form';

import { useReservationStore } from '@store';

import type { PickListOption, ReservationFormValues, TicketPersonFormField } from '../../types/reservation';
import {
  CERT_NUMBER_MAP,
  GREEK_CERT_OPTION_VALUES,
  GREEK_NATIONALITY_VALUE,
  NATIONALITY_MAP,
  OTHER_CERT_OPTION_VALUES,
  OTHER_NATIONALITY_VALUE,
  TYPE_OF_CERT_MAP,
  certOptionsForNationality,
  hasNationalityCertPattern as fieldsHaveNationalityCertPattern,
  orderNationalityCertFields,
} from './nationalityCertOrder';

export function useNationalityCertPattern(ticketPersonFormFields: TicketPersonFormField[]) {
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const setTicketPersonField = useReservationStore((state) => state.setTicketPersonField);
  const { setValue, clearErrors, formState } = useFormContext<ReservationFormValues>();

  const sortedFields = useMemo(
    () => [...ticketPersonFormFields].sort((a, b) => a.sortOrder - b.sortOrder),
    [ticketPersonFormFields],
  );

  const hasNationalityCertPattern = useMemo(() => fieldsHaveNationalityCertPattern(sortedFields), [sortedFields]);

  const nationalityField = useMemo(
    () =>
      hasNationalityCertPattern
        ? (sortedFields.find((f) => f.ticketPersonMap === NATIONALITY_MAP) ?? null)
        : null,
    [hasNationalityCertPattern, sortedFields],
  );

  // Move TypeOfCertificate and CertificationNumber to appear right after Nationality
  const displayFields = useMemo(() => orderNationalityCertFields(sortedFields), [sortedFields]);

  /** Returns filtered options for the TypeOfCertificate dropdown based on the ticket's selected nationality. */
  const getCertOptions = (ticketId: string, field: TicketPersonFormField): PickListOption[] => {
    const nationalityId =
      hasNationalityCertPattern && field.ticketPersonMap === TYPE_OF_CERT_MAP
        ? nationalityField?.dynamicAttributeId
        : undefined;
    const nationalityValue = nationalityId
      ? (ticketPersonData[ticketId]?.[nationalityId] as string | undefined)
      : undefined;
    return certOptionsForNationality(nationalityValue, field.pickListOptions, !!nationalityId);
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
