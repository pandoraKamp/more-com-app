import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import DashedLine from 'react-native-dashed-line';
import dayjs from 'dayjs';
import { Config } from 'react-native-config';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useOrdersStore, useUserStore } from '@store';

import ItemCard from '@components/ItemCard';
import ItemHeader from '@components/ItemHeader';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';
import Spacer from '@components/Spacer';
import TicketDetails from './TicketDetails';
import BarcodeDisplay from './BarcodeDisplay';
import WalletButtons from './WalletButtons';
import GovBarcode from './GovBarcode';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const placeholder = require('../../../assets/images/barcode_placeholder.png');
const gov_placeholder = require('../../../assets/images/gov_verfication.png');

const TicketCard = ({
  ticket,
  hasBothCanceledAndActive,
}: {
  ticket: OrderTicket;
  hasBothCanceledAndActive?: boolean;
}) => {
  const screenWidth = useWindowDimensions().width;
  const isCancelled = ticket.status === ORDER_STATUS.CANCELLED;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment ?? false;
  const isPending =
    ticket.status === ORDER_STATUS.PENDING || ticket.status === ORDER_STATUS.IN_PROGRESS || isIrisPending;
  const isDelayed = !ticket.isDeliveryAllowed;
  const isCompleted = ticket.status === ORDER_STATUS.COMPLETED;
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const orderDetails = useOrdersStore()?.orderDetails;
  const allTickets = useOrdersStore()?.orderTickets ?? [];
  const language = useUserStore()?.selectedLanguage?.code;
  const country = useUserStore()?.selectedCountry;
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const isGov = useOrdersStore()?.orderDetails?.isGovWalletEnabled ?? false;

  return (
    <ItemCard isCancelled={isCancelled} isPending={isPending} isDelayed={isDelayed}>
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
      {isCompleted && !isGov && !isDelayed ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 8 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <BarcodeDisplay value={ticket.barcode} />
          {ticket.barcode !== '' ? (
            <>
              <Spacer spacing={6} />
              <WalletButtons contentId={ticket.contentId} ticketId={ticket.id} status={ticket.status} allTickets={allTickets} />
            </>
          ) : null}
          <Spacer spacing={8} />
        </>
      ) : null}
      {isGov && !isCancelled ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 8 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <GovBarcode ticketId={ticket.id} status={ticket.govStatus} />
        </>
      ) : null}
      {hasBothCanceledAndActive && isCancelled && !isGov ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 8 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={[styles.imageContainer]}>
            <Image source={placeholder} style={styles.image} blurRadius={2} />
          </View>
        </>
      ) : null}
      {hasBothCanceledAndActive && isCancelled && isGov ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 8 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={[styles.imageContainer]}>
            <Image source={gov_placeholder} style={styles.govImage} blurRadius={2} />
          </View>
        </>
      ) : null}
    </ItemCard>
  );
};

const styles = StyleSheet.create({
  ticketTitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  imageContainer: { alignItems: 'center', minHeight: 126 },
  image: { width: 265, height: 67, opacity: 0.2 },
  govImage: { width: 342, height: 168 },
});

export default TicketCard;
