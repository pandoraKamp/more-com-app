import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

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
          <Text style={ticketTextStyle}>{ticket.title}</Text>
          <Spacer spacing={8} />
        </>
      ) : null}
      {ticket.nameSurname !== '' ? (
        <>
          <Text style={sectionTitleStyle}>
            {t('Full Name')} <Text style={ticketTextStyle}>{ticket.nameSurname}</Text>
          </Text>
          <Spacer spacing={4} />
        </>
      ) : null}
      {ticket.arrivalTime !== '' && ticket.status !== ORDER_STATUS.CANCELLED ? (
        <Text style={sectionTitleStyle}>
          {t('Arrival Time')} <Text style={ticketTextStyle}>{ticket.arrivalTime}</Text>
        </Text>
      ) : (
        <Text style={sectionTitleStyle}>
          {t('Zone/Discount')} <Text style={ticketTextStyle}>{ticket.zone}</Text>
        </Text>
      )}
      <Spacer spacing={4} />
      <Text style={sectionTitleStyle}>
        {t('Section')} <Text style={ticketTextStyle}>{ticket.section}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={sectionTitleStyle}>
        {t('Row/Seat')} <Text style={ticketTextStyle}>{ticket.rowSeat}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={sectionTitleStyle}>
        {t('Price')} <Text style={ticketTextStyle}>{ticket.price}</Text>
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  ticketText: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  sectionTitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default TicketDetails;
