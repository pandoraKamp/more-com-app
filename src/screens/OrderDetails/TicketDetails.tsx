import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';

const TicketDetails = ({ ticket }: { ticket: OrderTicket }) => {
  const t = useT();

  return (
    <View>
      {ticket.nameSurname !== '' ? (
        <>
          <Text style={styles.sectionTitle}>
            {t('Full Name')} <Text style={styles.ticketText}>{ticket.nameSurname}</Text>
          </Text>
          <Spacer spacing={4} />
        </>
      ) : null}
      <Text style={styles.sectionTitle}>
        {t('Zone/Discount')} <Text style={styles.ticketText}>{ticket.zone}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={styles.sectionTitle}>
        {t('Section')} <Text style={styles.ticketText}>{ticket.section}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={styles.sectionTitle}>
        {t('Row/Seat')} <Text style={styles.ticketText}>{ticket.rowSeat}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={styles.sectionTitle}>
        {t('Price')} <Text style={styles.ticketText}>{ticket.price}</Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  ticketText: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  sectionTitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.grey[700],
  },
});

export default TicketDetails;
