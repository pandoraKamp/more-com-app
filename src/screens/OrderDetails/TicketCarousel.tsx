import React from 'react';

import { useOrdersStore } from '@store';

import ItemCarousel from '@components/ItemCarousel';
import WarningBanner from '@components/WarningBanner';
import { useT } from '@transifex/react';
import { View } from 'react-native';
import TicketTitle from './TicketTitle';
import TicketCard from './TicketCard';
import CarouselSkeleton from './CarouselSkeleton';
import HolderSheetProvider from './holder/HolderSheetProvider';
import { hasHolderPending } from './helpers/holderPending';
import { CarouselIndexProvider, useCarouselAlignmentProvider } from './CarouselAlignmentContext';

import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const TicketCarousel = ({
  tickets,
  isLoading,
  onHolderSaved,
}: {
  tickets: OrderTicket[];
  isLoading: boolean;
  onHolderSaved: () => void;
}) => {
  const t = useT();
  const [currentTicket, setCurrentTicket] = React.useState(1);
  const isGov = useOrdersStore()?.orderDetails?.isGovWalletEnabled;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment;
  const barcodeType = useOrdersStore()?.orderDetails?.barcodeType;
  // Everything TicketCard's layout depends on; when it changes, heights are re-measured from scratch
  const layoutKey = React.useMemo(
    () => JSON.stringify([tickets, isGov, isIrisPending, barcodeType]),
    [tickets, isGov, isIrisPending, barcodeType],
  );
  const { value, Provider } = useCarouselAlignmentProvider(layoutKey);

  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;
  const hasBothCanceledAndActive =
    tickets.some((ticket) => ticket.status === ORDER_STATUS.CANCELLED) &&
    tickets.some((ticket) => ticket.status === ORDER_STATUS.COMPLETED);
  const hasBothGovAndNoGov =
    tickets.some((ticket) => ticket.govShowBarcode) && tickets.some((ticket) => !ticket.govShowBarcode);

  const renderTicket = (ticket: OrderTicket) => {
    const index = tickets.indexOf(ticket);
    return (
      <CarouselIndexProvider key={layoutKey} value={index}>
        <TicketCard
          ticket={ticket}
          hasBothCanceledAndActive={hasBothCanceledAndActive}
          hasBothGovAndNoGov={hasBothGovAndNoGov}
        />
      </CarouselIndexProvider>
    );
  };

  // Not gated on isLoading: a refetch keeps the stored tickets, so the banner stays while a save refetches.
  const banner = hasHolderPending(tickets) ? (
    <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
      <WarningBanner
        title={t('Your tickets are almost ready')}
        text={t('Fill in the holder details and your tickets will be ready right away.')}
      />
    </View>
  ) : null;

  if (isLoading) {
    return (
      <HolderSheetProvider onSaved={onHolderSaved}>
        {banner}
        <CarouselSkeleton />
      </HolderSheetProvider>
    );
  }

  if (!tickets || tickets.length === 0) {
    return <HolderSheetProvider onSaved={onHolderSaved}>{null}</HolderSheetProvider>;
  }

  const HeaderComponent = <TicketTitle totalTickets={tickets.length} currentTicket={currentTicket} />;

  return (
    <HolderSheetProvider onSaved={onHolderSaved}>
      {banner}
      <Provider value={value}>
        <ItemCarousel
          data={tickets}
          renderItem={renderTicket}
          keyExtractor={keyExtractor}
          HeaderComponent={HeaderComponent}
          showDots={tickets.length > 1}
          onIndexChange={(index) => setCurrentTicket(index + 1)}
        />
      </Provider>
    </HolderSheetProvider>
  );
};

export default TicketCarousel;
