import React from 'react';

import ItemCarousel from '@components/ItemCarousel';
import TicketTitle from './TicketTitle';
import TicketCard from './TicketCard';
import CarouselSkeleton from './CarouselSkeleton';
import { CarouselIndexProvider, useCarouselAlignmentProvider } from './CarouselAlignmentContext';

import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const TicketCarousel = ({ tickets, isLoading }: { tickets: OrderTicket[]; isLoading: boolean }) => {
  const [currentTicket, setCurrentTicket] = React.useState(1);
  const { value, Provider } = useCarouselAlignmentProvider();

  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;
  const hasBothCanceledAndActive =
    tickets.some((t) => t.status === ORDER_STATUS.CANCELLED) &&
    tickets.some((t) => t.status === ORDER_STATUS.COMPLETED);
  const hasBothGovAndNoGov = tickets.some((t) => t.govShowBarcode) && tickets.some((t) => !t.govShowBarcode);

  const renderTicket = (ticket: OrderTicket) => {
    const index = tickets.indexOf(ticket);
    return (
      <CarouselIndexProvider value={index}>
        <TicketCard
          ticket={ticket}
          hasBothCanceledAndActive={hasBothCanceledAndActive}
          hasBothGovAndNoGov={hasBothGovAndNoGov}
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
