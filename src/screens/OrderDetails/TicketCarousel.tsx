import React from 'react';

import { useOrdersStore } from '@store';

import ItemCarousel from '@components/ItemCarousel';
import TicketTitle from './TicketTitle';
import TicketCard from './TicketCard';
import CarouselSkeleton from './CarouselSkeleton';
import { CarouselIndexProvider, useCarouselAlignmentProvider } from './CarouselAlignmentContext';
import { useShareStatusValue } from './sendTickets/useShareStatus';

import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { getOwnerLabel } from '../../helpers/ticketShareRules';

const TicketCarousel = ({ tickets, isLoading }: { tickets: OrderTicket[]; isLoading: boolean }) => {
  const [currentTicket, setCurrentTicket] = React.useState(1);
  const isGov = useOrdersStore()?.orderDetails?.isGovWalletEnabled;
  const isIrisPending = useOrdersStore()?.orderDetails?.hasPendingServiceFeePayment;
  const barcodeType = useOrdersStore()?.orderDetails?.barcodeType;
  const shareStatus = useShareStatusValue();
  // Everything TicketCard's layout depends on; when it changes, heights are re-measured from scratch
  const layoutKey = React.useMemo(
    () => JSON.stringify([tickets, isGov, isIrisPending, barcodeType, shareStatus]),
    [tickets, isGov, isIrisPending, barcodeType, shareStatus],
  );
  const { value, Provider } = useCarouselAlignmentProvider(layoutKey);

  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;
  const hasBothCanceledAndActive =
    tickets.some((t) => t.status === ORDER_STATUS.CANCELLED) &&
    tickets.some((t) => t.status === ORDER_STATUS.COMPLETED);
  const hasBothGovAndNoGov = tickets.some((t) => t.govShowBarcode) && tickets.some((t) => !t.govShowBarcode);

  const renderTicket = (ticket: OrderTicket) => {
    const index = tickets.indexOf(ticket);
    return (
      <CarouselIndexProvider key={layoutKey} value={index}>
        <TicketCard
          ticket={ticket}
          hasBothCanceledAndActive={hasBothCanceledAndActive}
          hasBothGovAndNoGov={hasBothGovAndNoGov}
          isHighlighted={getOwnerLabel(ticket, shareStatus)?.kind === 'accepted'}
        />
      </CarouselIndexProvider>
    );
  };

  if (isLoading) {
    return <CarouselSkeleton />;
  }

  if (!tickets || tickets.length === 0) {
    return null;
  }

  const HeaderComponent = <TicketTitle totalTickets={tickets.length} currentTicket={currentTicket} />;

  return (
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
  );
};

export default TicketCarousel;
