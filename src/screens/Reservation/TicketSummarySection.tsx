import React from 'react';
import { useT } from '@transifex/react';
import { Platform, StyleSheet, Text, View } from 'react-native';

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
      {tickets.map((ticket, index) => {
        const priceListName = ticket.priceListItem?.name ?? '';
        const discountName = ticket.discount?.name ?? '';
        const section = ticket.seat?.section ?? null;
        const row = ticket.seat?.row ?? null;
        const number = ticket.seat?.number ?? null;
        const isNumbered = ticket?.seat?.isNumbered ?? false;
        return (
          <React.Fragment key={index}>
            <View style={styles.row}>
              <Text style={styles.title} numberOfLines={2}>
                {priceListName} - <Text style={[styles.title, styles.italics]}>{discountName}</Text>
              </Text>
              <Text style={styles.title}>
                {ticket.price.toFixed(2)} {currency}
              </Text>
            </View>
            {isNumbered ? (
              <Text style={styles.subtitle} numberOfLines={1}>
                {t('Section')} {section} -{' '}
                <Text style={styles.subtitle}>
                  {row}/{number}
                </Text>
              </Text>
            ) : null}
            {index < tickets.length - 1 && <Spacer spacing={8} />}
          </React.Fragment>
        );
      })}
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
  title: {
    lineHeight: 24,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    maxWidth: '80%'
  },
  italics: {
    fontFamily: Theme.fonts.fontFamily.italic,
    fontStyle: Platform.OS === 'ios' ? 'italic' : 'normal',
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[300],
  },
});

export default TicketSummarySection;
