import React from 'react';
import { StyleSheet } from 'react-native';

import ItemCarousel from '@components/ItemCarousel';
import TicketTitle from './TicketTitle';
import TicketCard from './TicketCard';
import CarouselSkeleton from './CarouselSkeleton';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';

const TicketCarousel = ({ tickets, isLoading }: { tickets: OrderTicket[]; isLoading: boolean }) => {
  const [currentTicket, setCurrentTicket] = React.useState(1);
  const keyExtractor = (item: OrderTicket, index: number) => `ticket-${index}-${item.barcode}`;
  const hasBothCanceledAndActive =
    tickets.some((t) => t.status === ORDER_STATUS.CANCELLED) &&
    tickets.some((t) => t.status === ORDER_STATUS.COMPLETED);
  const hasBothGovAndNoGov = tickets.some((t) => t.govShowBarcode) && tickets.some((t) => !t.govShowBarcode);

  const renderTicket = (ticket: OrderTicket) => (
    <TicketCard
      ticket={ticket}
      hasBothCanceledAndActive={hasBothCanceledAndActive}
      hasBothGovAndNoGov={hasBothGovAndNoGov}
    />
  );

  if (isLoading) {
    return <CarouselSkeleton />;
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
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default TicketCarousel;
