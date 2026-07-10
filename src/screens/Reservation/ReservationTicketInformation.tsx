import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useReservationStore } from '@store';
import { isTicketPersonComplete } from './ticketPersonUtils';
import { useNationalityCertPattern } from './useNationalityCertPattern';

import Spacer from '@components/Spacer';
import ReservationExpandable from './ReservationExpandable';
import TicketFormField from './TicketFormField';
import RegisteredFieldView from './RegisteredFieldView';

import { PRODUCER_ID_KOK, type TicketPersonFormField } from '../../types/reservation';
import { Theme } from '@theme';

export type ReservationTicketInformationRef = {
  expandToFirstError: (errors: any) => string | null;
};

const ReservationTicketInformation = forwardRef<ReservationTicketInformationRef>((_, ref) => {
  const t = useT();
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const ticketPersonFormFields = useReservationStore((state) => state.reservationData?.ticketPersonFormFields);
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const data = useReservationStore((state) => state.reservationData);
  const setTicketPersonField = useReservationStore((state) => state.setTicketPersonField);
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null);

  const isKokEvent =
    data?.producer?.id === PRODUCER_ID_KOK && ticketPersonFormFields?.some((f) => f.ticketPersonMap === 'Age');

  const kokAgeField = useMemo(
    () => (isKokEvent ? ticketPersonFormFields?.find((f) => f.ticketPersonMap === 'Age') ?? null : null),
    [isKokEvent, ticketPersonFormFields],
  );

  const { displayFields, getCertOptions, shouldHideCertField, onNationalityChange } = useNationalityCertPattern(
    ticketPersonFormFields ?? [],
  );

  useEffect(() => {
    if (tickets?.length) setExpandedTicketId(tickets[0].id);
  }, [tickets?.length]);
  
    const isTicketFormComplete = useCallback(
    (ticketId: number, fields: TicketPersonFormField[]) =>
      isTicketPersonComplete(
        ticketId,
        fields,
        ticketPersonData,
        isKokEvent,
        kokAgeField?.dynamicAttributeId,
      ),
    [ticketPersonData, isKokEvent, kokAgeField],
  );

  useImperativeHandle(ref, () => ({
    expandToFirstError: (errors: any) => {
      const ticketErrors = errors?.ticketPersonData;
      if (!ticketErrors || !tickets) return null;
      for (const ticket of tickets) {
        const ticketId = String(ticket.id);
        const ticketFieldErrors = ticketErrors[ticketId];
        if (ticketFieldErrors) {
          // Walk displayFields in visual order to find the first errored field
          const firstVisibleField = displayFields.find(
            (f) => !shouldHideCertField(ticketId, f) && ticketFieldErrors[f.dynamicAttributeId],
          );
          if (firstVisibleField) {
            setExpandedTicketId(ticket.id);
            return `ticketPersonData.${ticketId}.${firstVisibleField.dynamicAttributeId}`;
          }
        }
      }
      return null;
    },
  }));

  if (!tickets?.length || !ticketPersonFormFields?.length) return null;

  const handleToggle = (ticketId: number) => {
    setExpandedTicketId((prev) => (prev === ticketId ? null : ticketId));
  };

  return (
    <RegisteredFieldView fieldName="ticketPersonData" style={styles.container}>
      <Text style={styles.title}>{t('Ticket Information')}</Text>
      <Spacer spacing={16} />
      {tickets.map((ticket, index) => {
        const ticketId = String(ticket.id);
        const certTypeAttrId = displayFields.find((f) => f.ticketPersonMap === 'TypeOfCertificate')?.dynamicAttributeId;
        const certificateType = certTypeAttrId
          ? (ticketPersonData[ticketId]?.[certTypeAttrId] as string | undefined)
          : undefined;

        return (
          <React.Fragment key={ticket.id}>
            <ReservationExpandable
              ticket={ticket}
              expanded={expandedTicketId === ticket.id}
              completed={isTicketFormComplete(ticket.id, displayFields)}
              onToggle={() => handleToggle(ticket.id)}
            >
              <Spacer spacing={16} />
              {displayFields.map((field, fieldIndex) => {
                if (shouldHideCertField(ticketId, field)) return null;

                const fieldName = `ticketPersonData.${ticketId}.${field.dynamicAttributeId}`;
                return (
                  <RegisteredFieldView key={field.dynamicAttributeId} fieldName={fieldName} style={fieldIndex > 0 ? styles.fieldSpacing : undefined}>
                    <TicketFormField
                      name={`ticketPersonData.${ticketId}.${field.dynamicAttributeId}`}
                      value={ticketPersonData[ticketId]?.[field.dynamicAttributeId] ?? ''}
                      field={
                        field.ticketPersonMap === 'TypeOfCertificate'
                          ? { ...field, pickListOptions: getCertOptions(ticketId, field) }
                          : field
                      }
                      onChange={(value) => {
                        setTicketPersonField(ticketId, field.dynamicAttributeId, value);
                        if (field.ticketPersonMap === 'Nationality') {
                          onNationalityChange(ticketId, value as string);
                        }
                      }}
                      countryCodeValue={
                        field.ticketPersonMap === 'Phone'
                          ? (ticketPersonData[ticketId]?.[`${field.dynamicAttributeId}_prefix`] as string) ?? ''
                          : undefined
                      }
                      onChangeCountryCode={
                        field.ticketPersonMap === 'Phone'
                          ? (value) => setTicketPersonField(ticketId, `${field.dynamicAttributeId}_prefix`, value)
                          : undefined
                      }
                      certificateType={field.ticketPersonMap === 'CertificationNumber' ? certificateType : undefined}
                    />
                  </RegisteredFieldView>
                );
              })}
              <Spacer spacing={8} />
            </ReservationExpandable>
            {index < tickets.length - 1 ? <Spacer spacing={16} /> : null}
          </React.Fragment>
        );
      })}
      <Spacer spacing={24} />
    </RegisteredFieldView>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.h7,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  fieldSpacing: {
    marginTop: 16,
  },
});

export default ReservationTicketInformation;
