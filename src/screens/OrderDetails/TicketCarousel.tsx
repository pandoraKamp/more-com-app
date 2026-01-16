import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useT } from '@transifex/react';
import dayjs from 'dayjs';
import DashedLine from 'react-native-dashed-line';
import { useNavigation } from '@react-navigation/native';
import Config from 'react-native-config';

import { useOrdersStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import ItemCarousel from '@components/ItemCarousel';
import ItemCard from '@components/ItemCard';
import ItemHeader from '@components/ItemHeader';
import { MoreIcons } from '@components/icons';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';

import BarcodeDisplay from './BarcodeDisplay';
import WalletButtons from './WalletButtons';
import CalendarButton from './CalendarButton';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const TicketTitle = ({ totalTickets, currentTicket }: { totalTickets: number; currentTicket: number }) => {
  const t = useT();
  const cancelledTicketsCount = useOrdersStore()?.orderDetails?.cancelledTicketsCount || 0;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;

  return (
    <View style={[styles.simpleRow, { paddingHorizontal: 16 }]}>
      <MoreIcons name={'profile-ticket'} size={24} color={Theme.colors.darkBlue[900]} />
      <Spacer spacing={4} horizontal />
      <Text style={styles.ticketText}>
        {t('Tickets')} ({currentTicket}/{totalTickets})
      </Text>
      {!isCancelled && cancelledTicketsCount > 0 && (
        <View style={styles.cancelledContainer}>
          <Text style={styles.cancelledText}>
            {cancelledTicketsCount === 1
              ? `${cancelledTicketsCount} ${t('cancelled ticket')}`
              : `${cancelledTicketsCount} ${t('cancelled tickets')}`}
          </Text>
        </View>
      )}
    </View>
  );
};

const TicketCard = ({ ticket }: { ticket: OrderTicket }) => {
  const { selectedLanguage } = useUserStore();
  const t = useT();
  const screenWidth = useWindowDimensions().width;
  const isCancelled = ticket.status === ORDER_STATUS.CANCELLED;
  const isPending = ticket.status === ORDER_STATUS.PENDING || ticket.status === ORDER_STATUS.IN_PROGRESS;
  const isCompleted = ticket.status === ORDER_STATUS.COMPLETED;
  const navigation = useNavigation();
  const orderDetails = useOrdersStore()?.orderDetails;
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const language = useUserStore()?.selectedLanguage;
  const country = useUserStore()?.selectedCountry;

  return (
    <ItemCard isCancelled={isCancelled} isPending={isPending}>
      <ItemHeader imageUrl={ticket.imageUrl}>
        <Pressable
          onPress={() => {
            setCurrentUrl(
              `${Config.MINI_SITE_URL}/${country?.toLowerCase()}-${language?.code?.toLowerCase()}/tickets${
                orderDetails?.eventUrl
              }`,
            );
            // @ts-ignore - EventDetails exists in OrdersStack
            navigation.navigate('EventDetails');
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
        >
          <Text style={styles.ticketTitle} numberOfLines={2}>
            {ticket.title}
          </Text>
        </Pressable>
        <View style={{ flexGrow: 1 }} />
        <OrderListItemRow
          title={
            ticket.customTime
              ? ticket?.customDate
                ? `${ticket?.customDate}, ${ticket.customTime}`
                : `${dayjs(ticket.eventDateTime).locale(selectedLanguage?.code).format('ddd, DD MMM YYYY')}, ${
                    ticket.customTime
                  }`
              : dayjs(ticket.eventDateTime).locale(selectedLanguage?.code).format('ddd, DD MMM YYYY hh:mm')
          }
          icon={'calendar'}
        />
        <OrderListItemRow title={ticket.location} icon={'location-marker'} />
      </ItemHeader>
      <Spacer spacing={8} />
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
      {isCompleted ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <DashedLine
            dashLength={10}
            dashGap={10}
            dashColor={Theme.colors.grey[600]}
            style={{ maxWidth: screenWidth - 32 }}
          />
          <Spacer spacing={8} />
          <BarcodeDisplay value={ticket.barcode} />
          {ticket.barcode !== '' ? (
            <>
              <Spacer spacing={6} />
              <WalletButtons contentId={ticket.contentId} ticketId={ticket.id} status={ticket.status} />
            </>
          ) : null}
          <CalendarButton />
          <Spacer spacing={8} />
        </>
      ) : null}
    </ItemCard>
  );
};

const TicketCarousel = ({ tickets }: { tickets: OrderTicket[] }) => {
  const [currentTicket, setCurrentTicket] = React.useState(1);

  const renderTicket = (ticket: OrderTicket) => <TicketCard ticket={ticket} />;

  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;

  const HeaderComponent = <TicketTitle totalTickets={tickets.length} currentTicket={currentTicket} />;

  return (
    <ItemCarousel
      data={tickets}
      renderItem={renderTicket}
      keyExtractor={keyExtractor}
      HeaderComponent={HeaderComponent}
      showDots={tickets.length > 1}
      onIndexChange={(index) => setCurrentTicket(index + 1)}
    />
  );
};

const styles = StyleSheet.create({
  ticketText: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  ticketTitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  sectionTitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.grey[700],
  },
  cancelledContainer: {
    backgroundColor: Theme.colors.red[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  cancelledText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.white,
  },
});

export default TicketCarousel;
