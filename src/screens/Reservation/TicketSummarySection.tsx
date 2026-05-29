import React from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { ReservationTicket } from '../../types/reservation';

type TicketSummarySectionProps = {
  tickets: ReservationTicket[];
  currency: string | undefined;
};

const TicketSummarySection = ({ tickets, currency }: TicketSummarySectionProps) => {
  const t = useT();

  return (
    <>
      <Text style={styles.sectionLabel}>{`${t('Tickets')} (${tickets.length})`}</Text>
      <Spacer spacing={4} />
      {tickets.map((ticket, index) => (
        <React.Fragment key={index}>
          <View style={styles.row}>
            <Text style={styles.label}>{ticket.discount?.name}</Text>
            <Text style={styles.label}>
              {ticket.price.toFixed(2)} {currency}
            </Text>
          </View>
          {index < tickets.length - 1 && <Spacer spacing={8} />}
        </React.Fragment>
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionLabel: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
  },
  label: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
  },
});

export default TicketSummarySection;
