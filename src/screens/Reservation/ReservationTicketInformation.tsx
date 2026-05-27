import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { Theme } from '@theme';
import Spacer from '@components/Spacer';
import { useReservationStore } from '@store';

import ReservationExpandable from './ReservationExpandable';
import TicketFormField from './TicketFormField';

const ReservationTicketInformation = () => {
  const t = useT();
  const tickets = useReservationStore((state) => state.reservationData?.tickets);
  const ticketPersonFormFields = useReservationStore((state) => state.reservationData?.ticketPersonFormFields);
  const ticketPersonData = useReservationStore((state) => state.ticketPersonData);
  const setTicketPersonField = useReservationStore((state) => state.setTicketPersonField);

  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null);

  // Default first ticket open once tickets load
  React.useEffect(() => {
    if (tickets?.length) setExpandedTicketId(tickets[0].id);
  }, [tickets?.length]);

  if (!tickets?.length || !ticketPersonFormFields?.length) return null;

  const handleToggle = (ticketId: number) => {
    setExpandedTicketId((prev) => (prev === ticketId ? null : ticketId));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{t('Ticket Information')}</Text>
      <Spacer spacing={16} />
      {tickets.map((ticket, index) => (
        <React.Fragment key={ticket.id}>
          <ReservationExpandable
            priceListName={ticket.priceListItem?.name}
            discountName={ticket.discount?.name}
            expanded={expandedTicketId === ticket.id}
            onToggle={() => handleToggle(ticket.id)}
          >
            <Spacer spacing={16} />
            {ticketPersonFormFields.map((field, fieldIndex) => (
              <View key={field.dynamicAttributeId} style={fieldIndex > 0 ? styles.fieldSpacing : undefined}>
                <TicketFormField
                  field={field}
                  value={ticketPersonData[String(ticket.id)]?.[field.dynamicAttributeId] ?? ''}
                  onChange={(value) =>
                    setTicketPersonField(String(ticket.id), field.dynamicAttributeId, value)
                  }
                  countryCodeValue={
                    field.ticketPersonMap === 'Phone'
                      ? ((ticketPersonData[String(ticket.id)]?.[`${field.dynamicAttributeId}_prefix`] as string) ?? '')
                      : undefined
                  }
                  onChangeCountryCode={
                    field.ticketPersonMap === 'Phone'
                      ? (value) => setTicketPersonField(String(ticket.id), `${field.dynamicAttributeId}_prefix`, value)
                      : undefined
                  }
                />
              </View>
            ))}
            <Spacer spacing={8} />
          </ReservationExpandable>
          {index < tickets.length - 1 && <Spacer spacing={16} />}
        </React.Fragment>
      ))}
      <Spacer spacing={24} />
    </View>
  );
};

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
