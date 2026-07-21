import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';

const TicketDetails = ({
  ticket,
  isDisabled,
  hasTitle,
}: {
  ticket: OrderTicket;
  isDisabled?: boolean;
  hasTitle?: boolean;
}) => {
  const t = useT();
  const sectionTitleStyle = [
    styles.sectionTitle,
    { color: isDisabled ? Theme.colors.grey[600] : Theme.colors.grey[700] },
  ];
  const ticketTextStyle = [
    styles.ticketText,
    { color: isDisabled ? Theme.colors.grey[700] : Theme.colors.darkBlue[900] },
  ];

  return (
    <View style={{ minHeight: 100 }}>
      {hasTitle ? (
        <>
          <Text style={ticketTextStyle}>{t(ticket.title)}</Text>
          <Spacer spacing={8} />
        </>
      ) : null}
      {ticket.nameSurname !== '' ? (
        <>
          <Text style={sectionTitleStyle}>
            {t('Full Name')} <Text style={ticketTextStyle}>{t(ticket.nameSurname)}</Text>
          </Text>
          <Spacer spacing={4} />
        </>
      ) : null}
      {ticket.arrivalTime !== '' ? (
        <Text style={sectionTitleStyle}>
          {t('Arrival Time')} <Text style={ticketTextStyle}>{t(ticket.arrivalTime)}</Text>
        </Text>
      ) : (
        <Text style={sectionTitleStyle}>
          {t('Zone/Discount')} <Text style={ticketTextStyle}>{t(ticket.zone)}</Text>
        </Text>
      )}
      <Spacer spacing={4} />
      <Text style={sectionTitleStyle}>
        {t('Section')} <Text style={ticketTextStyle}>{t(ticket.section)}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={sectionTitleStyle}>
        {t('Row/Seat')} <Text style={ticketTextStyle}>{t(ticket.rowSeat)}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={sectionTitleStyle}>
        {t('Price')} <Text style={ticketTextStyle}>{t(ticket.price)}</Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  ticketText: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
  sectionTitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});

export default TicketDetails;
