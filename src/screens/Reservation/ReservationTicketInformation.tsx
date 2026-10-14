import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { useT } from '@transifex/react';

import { fetchCities } from '@api';
import { useReservationStore, useUserStore } from '@store';
import {
  isFieldVisible,
  isTicketPersonComplete,
  KOK_AGE_CONDITIONAL_MAPS,
  isKokAgeEligible,
  isOlympiacosSportscardWaived,
} from './ticketPersonUtils';
import { useNationalityCertPattern } from './useNationalityCertPattern';

import Spacer from '@components/Spacer';
import ReservationExpandable from './ReservationExpandable';
import TicketFormField from './TicketFormField';
import RegisteredFieldView from './RegisteredFieldView';
import PerTicketProducts from './PerTicketProducts';

import {
  PRODUCER_ID_KOK,
  PRODUCER_ID_OLYMPIACOS,
  type ReservationTicket,
  type TicketPersonFormField,
} from '../../types/reservation';
import { Theme } from '@theme';

const ReservationTicketInformation = forwardRef((_, ref) => {
  const t = useT();
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const ticketPersonFormFields = useReservationStore((state) => state.reservationData?.ticketPersonFormFields);
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const data = useReservationStore((state) => state.reservationData);
  const setTicketPersonField = useReservationStore((state) => state.setTicketPersonField);
  const products = useReservationStore((state) => state.products);
  const hasPerTicketProducts = products.some((p) => p.isPerTicket);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [instantExpandIds, setInstantExpandIds] = useState<Set<number>>(new Set());
  const totalPrice = useReservationStore((state) => state.totalAmount);
  const isFreeOrder = useMemo(() => totalPrice === 0, [totalPrice]);
  const cities = useUserStore((state) => state.cities);
  const setCities = useUserStore((state) => state.setCities);
  const selectedCountry = useUserStore((state) => state.selectedCountry);
  const selectedLanguage = useUserStore((state) => state.selectedLanguage);
  const isOlympiacosEvent = data?.producer?.id === PRODUCER_ID_OLYMPIACOS;

  const isKokEvent =
    data?.producer?.id === PRODUCER_ID_KOK && ticketPersonFormFields?.some((f) => f.ticketPersonMap === 'Age');

  const kokAgeField = useMemo(
    () => (isKokEvent ? ticketPersonFormFields?.find((f) => f.ticketPersonMap === 'Age') ?? null : null),
    [isKokEvent, ticketPersonFormFields],
  );

  const { displayFields, getCertOptions, onNationalityChange, onCertTypeChange } = useNationalityCertPattern(
    ticketPersonFormFields ?? [],
  );

  useEffect(() => {
    if (tickets?.length) setExpandedIds(new Set([tickets[0].id]));
  }, [tickets?.length]);

  const cityFieldAttrId = useMemo(
    () => (ticketPersonFormFields ?? []).find((f) => f.ticketPersonMap === 'City')?.dynamicAttributeId,
    [ticketPersonFormFields],
  );

  useEffect(() => {
    if (cityFieldAttrId && cities.length === 0) {
      fetchCities(selectedCountry, selectedLanguage.code ?? 'en').then(setCities);
    }
  }, [cityFieldAttrId]);

  const handleCountryChange = useCallback(
    (ticketId: string, countryCode: string) => {
      // Reset the city field for this ticket whenever the country changes
      if (cityFieldAttrId) {
        setTicketPersonField(ticketId, cityFieldAttrId, '');
      }
      fetchCities(countryCode, selectedLanguage.code ?? 'en').then(setCities);
    },
    [cityFieldAttrId, selectedLanguage.code, setCities, setTicketPersonField],
  );

  const isTicketFormComplete = useCallback(
    (ticket: ReservationTicket, fields: TicketPersonFormField[]) =>
      isTicketPersonComplete(
        ticket,
        fields,
        ticketPersonData,
        isKokEvent,
        kokAgeField?.dynamicAttributeId,
        isOlympiacosEvent,
        isFreeOrder,
      ),
    [ticketPersonData, isKokEvent, kokAgeField, isOlympiacosEvent],
  );

  useImperativeHandle(ref, () => ({
    expandToFirstError: (errors: any) => {
      const ticketErrors = errors?.ticketPersonData;
      if (!ticketErrors || !tickets) return null;

      let firstErrorField: string | null = null;
      const ticketsWithErrors: number[] = [];

      for (const ticket of tickets) {
        const ticketId = String(ticket.id);
        const ticketFieldErrors = ticketErrors[ticketId];
        if (ticketFieldErrors) {
          // Walk displayFields in visual order to find the first errored field
          const firstVisibleField = displayFields.find(
            (f) => isFieldVisible(f, ticket, isFreeOrder) && ticketFieldErrors[f.dynamicAttributeId],
          );
          if (firstVisibleField) {
            ticketsWithErrors.push(ticket.id);
            if (!firstErrorField) {
              firstErrorField = `ticketPersonData.${ticketId}.${firstVisibleField.dynamicAttributeId}`;
            }
          }
        }
      }

      if (ticketsWithErrors.length > 0) {
        setExpandedIds((prev) => new Set([...prev, ...ticketsWithErrors]));
        setInstantExpandIds(new Set(ticketsWithErrors));
      }

      return firstErrorField;
    },
  }));

  if (!tickets?.length || (!ticketPersonFormFields?.length && !hasPerTicketProducts)) return null;

  const handleToggle = (ticketId: number) => {
    setInstantExpandIds(new Set());
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(ticketId)) {
        next.delete(ticketId);
      } else {
        next.add(ticketId);
      }
      return next;
    });
  };

  return (
    <RegisteredFieldView fieldName="ticketPersonData" style={styles.container}>
      <Spacer spacing={24} />
      <Text style={styles.title}>{t('Ticket Information')}</Text>
      <Spacer spacing={16} />
      {tickets.map((ticket, index) => {
        const ticketId = String(ticket.id);
        const certTypeAttrId = displayFields.find((f) => f.ticketPersonMap === 'TypeOfCertificate')?.dynamicAttributeId;
        const certificateType = certTypeAttrId
          ? (ticketPersonData[ticketId]?.[certTypeAttrId] as string | undefined)
          : undefined;
        const visibleFields = displayFields.filter((f) => isFieldVisible(f, ticket, isFreeOrder));
        const hasFields = visibleFields.length > 0;

        return (
          <React.Fragment key={ticket.id}>
            <ReservationExpandable
              ticket={ticket}
              expanded={expandedIds.has(ticket.id)}
              completed={isTicketFormComplete(ticket, displayFields)}
              onToggle={() => handleToggle(ticket.id)}
              skipExpandAnimation={instantExpandIds.has(ticket.id)}
            >
              {hasFields && <Spacer spacing={16} />}
              {displayFields.map((field, fieldIndex) => {
                if (!isFieldVisible(field, ticket, isFreeOrder)) return null;

                if (
                  isKokEvent &&
                  field.ticketPersonMap &&
                  KOK_AGE_CONDITIONAL_MAPS.has(field.ticketPersonMap) &&
                  !isKokAgeEligible(ticket.id, ticketPersonData as any, kokAgeField?.dynamicAttributeId)
                )
                  return null;

                // Olympiacos: hide SportsCard for underage AMKA holders
                if (
                  field.ticketPersonMap === 'SportsCard' &&
                  (isOlympiacosSportscardWaived(
                    ticketId,
                    ticketPersonFormFields ?? [],
                    ticketPersonData as any,
                    isOlympiacosEvent,
                  ) ||
                    isFreeOrder)
                )
                  return null;

                const fieldName = `ticketPersonData.${ticketId}.${field.dynamicAttributeId}`;
                return (
                  <RegisteredFieldView
                    key={field.dynamicAttributeId}
                    fieldName={fieldName}
                    style={fieldIndex > 0 ? styles.fieldSpacing : undefined}
                  >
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
                        if (field.ticketPersonMap === 'TypeOfCertificate') {
                          onCertTypeChange(ticketId);
                        }
                        if (field.ticketPersonMap === 'Country') {
                          handleCountryChange(ticketId, value as string);
                        }
                        if (isKokEvent && field.ticketPersonMap === 'Age') {
                          const age = parseInt(value as string, 10);
                          if (isNaN(age) || age < 14) {
                            displayFields.forEach((f) => {
                              if (f.ticketPersonMap && KOK_AGE_CONDITIONAL_MAPS.has(f.ticketPersonMap)) {
                                setTicketPersonField(ticketId, f.dynamicAttributeId, '');
                              }
                            });
                          }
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
              {hasPerTicketProducts && expandedIds.has(ticket.id) ? <PerTicketProducts ticketId={ticketId} /> : null}
              <Spacer spacing={8} />
            </ReservationExpandable>
            {index < tickets.length - 1 ? <Spacer spacing={16} /> : null}
          </React.Fragment>
        );
      })}
    </RegisteredFieldView>
  );
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
  },
  title: {
    color: Theme.colors.darkBlue[900],
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    includeFontPadding: false,
  },
  fieldSpacing: {
    marginTop: 16,
  },
});

export default ReservationTicketInformation;
