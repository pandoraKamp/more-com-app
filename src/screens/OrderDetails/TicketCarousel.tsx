import React from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useT } from '@transifex/react';
import dayjs from 'dayjs';
import DashedLine from 'react-native-dashed-line';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import Config from 'react-native-config';

import { useOrdersStore, useUserStore } from '@store';

import Spacer from '@components/Spacer';
import ItemCarousel from '@components/ItemCarousel';
import ItemCard from '@components/ItemCard';
import ItemHeader from '@components/ItemHeader';
import { MoreIcons } from '@components/icons';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import BarcodeDisplay from './BarcodeDisplay';
import WalletButtons from './WalletButtons';
import CalendarButton from './CalendarButton';
import TicketDetails from './TicketDetails';
import GovBarcode from './GovBarcode';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const TicketTitle = ({ totalTickets, currentTicket }: { totalTickets: number; currentTicket: number }) => {
  const t = useT();
  const cancelledTicketsCount = useOrdersStore()?.orderDetails?.cancelledTicketsCount || 0;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const tickets = useOrdersStore()?.orderTickets || [];
  const pendingGovTickets = tickets.filter((ticket: OrderTicket) => ticket.govStatus === ORDER_STATUS.PENDING).length;
  const hasCancelledTickets = !isCancelled && cancelledTicketsCount > 0;
  const isGovWalletEnabled = useOrdersStore()?.orderDetails?.isGovWalletEnabled ?? false;
  const showPendingGovInfo = isGovWalletEnabled && pendingGovTickets > 0;
  
  return (
    <View style={{ paddingHorizontal: 16 }}>
      <View style={[styles.simpleRow, { justifyContent: 'space-between' }]}>
        <View style={styles.simpleRow}>
          <MoreIcons name={'profile-ticket'} size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.ticketText}>
            {t('Tickets')} ({currentTicket}/{totalTickets})
          </Text>
        </View>
        {hasCancelledTickets ? (
          <View style={styles.cancelledContainer}>
            <Text style={styles.cancelledText}>
              {cancelledTicketsCount === 1
                ? `${cancelledTicketsCount} ${t('cancelled ticket')}`
                : `${cancelledTicketsCount} ${t('cancelled tickets')}`}
            </Text>
          </View>
        ) : null}
        {!hasCancelledTickets && showPendingGovInfo? (
          <View style={styles.simpleRow}>
            <MoreIcons name={'clock'} size={24} color={Theme.colors.orange[500]} />
            <Spacer spacing={4} horizontal />
            <Text style={styles.pendingGovText}>
              {pendingGovTickets === 1
                ? `${pendingGovTickets}/${totalTickets} ${t('requires verification')}`
                : `${pendingGovTickets}/${totalTickets} ${t('require verification')}`}
            </Text>
          </View>
        ) : null}
      </View>
      {hasCancelledTickets && showPendingGovInfo ? (
        <View style={[styles.simpleRow, { marginTop: 2 }]}>
          <MoreIcons name={'clock'} size={24} color={Theme.colors.orange[500]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.pendingGovText}>
            {pendingGovTickets === 1
              ? `${pendingGovTickets}/${totalTickets} ${t('requires verification')}`
              : `${pendingGovTickets}/${totalTickets} ${t('require verification')}`}
          </Text>
        </View>
      ) : null}
    </View>
  );
};

const TicketCard = ({ ticket }: { ticket: OrderTicket }) => {
  const screenWidth = useWindowDimensions().width;
  const isCancelled = ticket.status === ORDER_STATUS.CANCELLED;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment ?? false;
  const isPending =
    ticket.status === ORDER_STATUS.PENDING || ticket.status === ORDER_STATUS.IN_PROGRESS || isIrisPending;
  const isCompleted = ticket.status === ORDER_STATUS.COMPLETED;
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const orderDetails = useOrdersStore()?.orderDetails;
  const language = useUserStore()?.selectedLanguage?.code;
  const country = useUserStore()?.selectedCountry;
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const isGov = useOrdersStore()?.orderDetails?.isGovWalletEnabled ?? false;

  return (
    <ItemCard isCancelled={isCancelled} isPending={isPending}>
      <ItemHeader imageUrl={ticket.imageUrl}>
        <Pressable
          onPress={() => {
            setCurrentUrl(
              `${Config.MINI_SITE_URL}/${country?.toLowerCase()}-${language?.toLowerCase()}/tickets${
                orderDetails?.eventUrl
              }`,
            );
            navigation.push('EventDetails');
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
                : `${dayjs(ticket.eventDateTime).locale(language).format('ddd, DD MMM YYYY')}, ${ticket.customTime}`
              : dayjs(ticket.eventDateTime).locale(language).format('ddd, DD MMM YYYY hh:mm')
          }
          icon={'calendar'}
        />
        <OrderListItemRow title={ticket.location} icon={'location-marker'} />
      </ItemHeader>
      <Spacer spacing={8} />
      <TicketDetails ticket={ticket} />
      {isCompleted && !isGov ? (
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
      {isGov ? (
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
          <CalendarButton />
          <Spacer spacing={16} />
          <GovBarcode ticketId={ticket.id} status={ticket.govStatus}/>
        </>
      ) : null}
    </ItemCard>
  );
};

const TicketCarousel = ({ tickets, isLoading }: { tickets: OrderTicket[]; isLoading: boolean }) => {
  const { width } = useWindowDimensions();
  const [currentTicket, setCurrentTicket] = React.useState(1);
  const renderTicket = (ticket: OrderTicket) => <TicketCard ticket={ticket} />;
  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;

  if (isLoading) {
    return (
      <View style={{ paddingHorizontal: 16 }}>
        <SkeletonContent
          containerStyle={[{ flex: 1 }]}
          isLoading={true}
          boneColor={Theme.colors.grey[600]}
          layout={[{ key: 'title', width: 124, height: 24, borderRadius: 4, marginBottom: 16 }]}
        />
        <View style={styles.container}>
          <View style={styles.simpleRow}>
            <SkeletonContent
              containerStyle={{ left: 0 }}
              isLoading={true}
              boneColor={Theme.colors.grey[600]}
              layout={[{ key: 'image', width: 84, height: 84, borderRadius: 4 }]}
            />
            <Spacer spacing={8} horizontal />
            <View>
              <SkeletonContent
                containerStyle={{ left: 0 }}
                isLoading={true}
                boneColor={Theme.colors.grey[600]}
                layout={[{ key: 'title', width: 176, height: 16, borderRadius: 4 }]}
              />
              <View style={{ flexGrow: 1 }} />
              <SkeletonContent
                containerStyle={{ left: 0 }}
                isLoading={true}
                boneColor={Theme.colors.grey[600]}
                layout={[{ key: 'subtitle1', width: 176, height: 16, borderRadius: 4 }]}
              />
              <Spacer spacing={4} />
              <SkeletonContent
                containerStyle={{ left: 0 }}
                isLoading={true}
                boneColor={Theme.colors.grey[600]}
                layout={[{ key: 'subtitle2', width: 176, height: 16, borderRadius: 4 }]}
              />
            </View>
          </View>
          <Spacer spacing={16} />
          <SkeletonContent
            containerStyle={{ left: 0 }}
            isLoading={true}
            boneColor={Theme.colors.grey[600]}
            layout={[
              { key: 'label1', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
              { key: 'label2', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
              { key: 'label3', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
              { key: 'label4', width: 176, height: 16, borderRadius: 4, marginBottom: 4 },
            ]}
          />
        </View>
      </View>
    );
  }

  // If not loading, but no tickets, return null to avoid rendering empty carousel
  if (!tickets || tickets.length === 0) {
    return null;
  }

  // Render HeaderComponent here, because if tickets is empty, totalTickets should be 0.
  // And it will be rendered conditionally above.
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
  container: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: Theme.colors.white,
  },
  ticketText: {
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
  pendingGovText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.orange[500],
  },
});

export default TicketCarousel;
