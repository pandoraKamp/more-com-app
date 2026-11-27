import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import DashedLine from 'react-native-dashed-line';
import { Config } from 'react-native-config';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';

import { useAuthStore, useOrdersStore, useUserStore } from '@store';
import { formatEventDateTime } from '@utils/orderDetailsHelpers';

import ItemCard from '@components/ItemCard';
import ItemHeader from '@components/ItemHeader';
import OrderListItemRow from '@screens/Orders/OrderListItemRow';
import Spacer from '@components/Spacer';
import TicketDetails from './TicketDetails';
import BarcodeDisplay from './BarcodeDisplay';
import WalletButtons from './WalletButtons';
import GovBarcode from './GovBarcode';
import HolderLockedBox from './holder/HolderLockedBox';
import { isHolderPending } from './helpers/holderPending';

import { useCarouselSection } from './CarouselAlignmentContext';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { COMMON_ROUTES, TAB_ROUTES } from '../../constants/routes';

const placeholder = require('../../../assets/images/barcode_placeholder.png');
const gov_placeholder = require('../../../assets/images/gov_verfication.png');

const TicketCard = ({
  ticket,
  hasBothCanceledAndActive,
  hasBothGovAndNoGov,
  labelColor,
}: {
  ticket: OrderTicket;
  hasBothCanceledAndActive?: boolean;
  hasBothGovAndNoGov?: boolean;
  labelColor?: string;
}) => {
  const isCancelled = ticket.status === ORDER_STATUS.CANCELLED;
  const isHolderLocked = isHolderPending(ticket);
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment ?? false;
  const isPending =
    ticket.status === ORDER_STATUS.PENDING || ticket.status === ORDER_STATUS.IN_PROGRESS || isIrisPending;
  const isDelayed = !ticket.isDeliveryAllowed;
  const isCompleted = ticket.status === ORDER_STATUS.COMPLETED;
  const navigation = useNavigation<NativeStackNavigationProp<any>>();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const orderDetails = useOrdersStore()?.orderDetails;
  const allTickets = useOrdersStore()?.orderTickets ?? [];
  const format = useOrdersStore()?.orderDetails?.barcodeType ?? [];
  const language = useUserStore()?.selectedLanguage?.code;
  const country = useUserStore()?.selectedCountry;
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const isGov = useOrdersStore()?.orderDetails?.isGovWalletEnabled ?? false;
  const govShowBarcode = ticket?.govShowBarcode ?? false;
  const isQr = format === 'qrcode';
  const barcodeWidth = isQr ? 88 : 265;
  const barcodeHeight = isQr ? 86 : 67;

  const cardSection = useCarouselSection('card');
  const detailsSection = useCarouselSection('details');
  const barcodeSection = useCarouselSection('barcode');

  return (
    <ItemCard
      isCancelled={isCancelled}
      isPending={isPending}
      isDelayed={isDelayed}
      labelColor={labelColor}
      minHeight={cardSection.minHeight}
      onLayout={cardSection.onLayout}
    >
      <ItemHeader imageUrl={ticket.imageUrl}>
        <Pressable
          onPress={() => {
            const eventUrl = `${Config.MINI_SITE_URL}/${country?.toLowerCase()}-${language?.toLowerCase()}/tickets${
              orderDetails?.eventUrl
            }`;
            setCurrentUrl(eventUrl);
            if (isAuthenticated) {
              navigation.push(COMMON_ROUTES.EVENT_DETAILS);
            } else {
              // For unauthenticated users, navigate through HomeStack which has EventDetails
              navigation.navigate(TAB_ROUTES.HOME_STACK, {
                screen: COMMON_ROUTES.EVENT_DETAILS,
                params: { url: eventUrl },
              });
            }
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
        >
          <Text style={styles.ticketTitle} numberOfLines={2}>
            {ticket.title}
          </Text>
        </Pressable>
        <View style={{ flexGrow: 1 }} />
        <OrderListItemRow
          title={formatEventDateTime({
            eventDateTime: ticket.eventDateTime,
            language,
            customTime: ticket.customTime,
            customDate: ticket.customDate,
            arrivalTime: ticket.arrivalTime,
          })}
          icon={'calendar'}
        />
        <OrderListItemRow title={ticket.location} icon={'location-marker'} />
      </ItemHeader>
      <Spacer spacing={16} />
      <View
        onLayout={detailsSection.onLayout}
        style={detailsSection.minHeight ? { minHeight: detailsSection.minHeight } : undefined}
      >
        <TicketDetails ticket={ticket} />
      </View>
      {isHolderLocked ? <HolderLockedBox ticket={ticket} /> : null}
      {!isHolderLocked && isCompleted && !isGov && !isDelayed ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 4 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={16} />
          <BarcodeDisplay value={ticket.barcode} format={format} width={barcodeWidth} height={barcodeHeight} />
          {ticket.barcode !== '' ? (
            <>
              <Spacer spacing={6} />
              <WalletButtons
                contentId={ticket.contentId}
                ticketId={ticket.id}
                status={ticket.status}
                allTickets={allTickets}
                govStatus={ticket.govStatus}
              />
            </>
          ) : null}
          <Spacer spacing={8} />
        </>
      ) : null}
      {!isHolderLocked && isGov && !hasBothGovAndNoGov && !isCancelled && !isPending ? (
        <>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 4 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <GovBarcode
            barcode={ticket?.barcode}
            qrCode={ticket?.publicCode}
            ticketId={ticket.id}
            status={ticket.govStatus}
            govTicketType={ticket?.govTicketType}
            govShowBarcode={govShowBarcode}
            minHeight={barcodeSection.minHeight}
            onLayout={barcodeSection.onLayout}
          />
        </>
      ) : null}
      {hasBothCanceledAndActive && isCancelled && !isGov ? (
        <View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 4 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <View style={[styles.imageContainer]}>
            <Image source={placeholder} style={styles.image} />
          </View>
        </View>
      ) : null}
      {hasBothCanceledAndActive && isCancelled && isGov && !isPending ? (
        <View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 4 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={[styles.imageContainer]}>
            <Image source={gov_placeholder} style={styles.govImage} blurRadius={2} />
          </View>
        </View>
      ) : null}
      {!isHolderLocked && hasBothGovAndNoGov && isGov && !isCancelled ? (
        <View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <View style={{ paddingHorizontal: 4 }}>
            <DashedLine dashLength={10} dashGap={10} dashThickness={1} dashColor={Theme.colors.grey[600]} />
          </View>
          <Spacer spacing={8} />
          <Spacer spacing={8} />
          <GovBarcode
            barcode={ticket?.barcode}
            qrCode={ticket?.publicCode}
            ticketId={ticket.id}
            status={ticket.govStatus}
            govShowBarcode={govShowBarcode}
            govTicketType={ticket?.govTicketType}
            minHeight={barcodeSection.minHeight}
            onLayout={barcodeSection.onLayout}
          />
        </View>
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
  imageContainer: { alignItems: 'center' },
  image: { width: '100%', height: 132 },
  govImage: { width: 342, height: 168 },
});

export default TicketCard;
