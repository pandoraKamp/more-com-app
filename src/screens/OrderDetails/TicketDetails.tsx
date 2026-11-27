import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';
import dayjs from 'dayjs';

import { useUserStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { MoreIcons } from '@components/icons';
import { isHolderPending } from './helpers/holderPending';

const TicketDetails = ({
  ticket,
  isDisabled,
  hasTitle,
  hasZone = true,
  hasDate = false,
  hasPrice = true,
}: {
  ticket: OrderTicket;
  isDisabled?: boolean;
  hasTitle?: boolean;
  hasZone?: boolean;
  hasDate?: boolean;
  hasPrice?: boolean;
}) => {
  const t = useT();
  const language = useUserStore((s) => s.selectedLanguage?.code);
  const formatDate = (date: string, format: string) => dayjs(date).locale(language).format(format);
  const displayDate = ticket.customDate
    ? ticket.customDate
    : formatDate(dayjs(ticket.eventDateTime), 'ddd D MMM YYYY, HH:mm');

  const sectionTitleStyle = [
    styles.sectionTitle,
    { color: isDisabled ? Theme.colors.grey[600] : Theme.colors.grey[700] },
  ];
  const ticketTextStyle = [
    styles.ticketText,
    { color: isDisabled ? Theme.colors.grey[700] : Theme.colors.darkBlue[900] },
  ];
  const ticketTitleStyle = [
    styles.eventTitle,
    { color: isDisabled ? Theme.colors.grey[700] : Theme.colors.darkBlue[900] },
  ];

  return (
    <View>
      {hasTitle ? (
        <>
          <Text style={ticketTitleStyle}>{t(ticket.title)}</Text>
          <Spacer spacing={4} />
        </>
      ) : null}
      {hasDate && displayDate ? (
        <>
          <View style={styles.row}>
            <MoreIcons
              name="calendar"
              size={24}
              color={isDisabled ? Theme.colors.darkBlue[200] : Theme.colors.darkBlue[900]}
            />
            <Spacer spacing={4} horizontal />
            <Text style={ticketTextStyle}>{displayDate}</Text>
          </View>
          <Spacer spacing={4} />
        </>
      ) : null}
      {ticket.nameSurname !== '' || isHolderPending(ticket) ? (
        <>
          <Text style={sectionTitleStyle}>
            {t('Full name')}{' '}
            <Text style={ticketTextStyle}>
              {isHolderPending(ticket) ? '-' : t(ticket.nameSurname ?? ticket.fullName)}
            </Text>
          </Text>
          <Spacer spacing={4} />
        </>
      ) : null}
      {ticket.arrivalTime && ticket.arrivalTime !== '' ? (
        <>
          <Text style={sectionTitleStyle}>
            {t('Arrival Time')} <Text style={ticketTextStyle}>{t(ticket.arrivalTime)}</Text>
          </Text>
          <Spacer spacing={4} />
        </>
      ) : hasZone ? (
        <>
          <Text style={sectionTitleStyle}>
            {t('Zone/Discount')} <Text style={ticketTextStyle}>{t(ticket.zone)}</Text>
          </Text>
          <Spacer spacing={4} />
        </>
      ) : null}
      <Text style={sectionTitleStyle}>
        {t('Section')} <Text style={ticketTextStyle}>{t(ticket.section)}</Text>
      </Text>
      <Spacer spacing={4} />
      <Text style={sectionTitleStyle}>
        {t('Row/Seat')} <Text style={ticketTextStyle}>{t(ticket.rowSeat ?? ticket?.seat)}</Text>
      </Text>
      <Spacer spacing={4} />
      {hasPrice ? (
        <Text style={sectionTitleStyle}>
          {t('Price')} <Text style={ticketTextStyle}>{t(ticket.price)}</Text>
        </Text>
      ) : null}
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
  eventTitle: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: -4,
  },
});

export default TicketDetails;
