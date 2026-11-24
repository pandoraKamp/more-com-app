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
import { useShareStatusValue } from './sendTickets/useShareStatus';

import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { getOwnerLabel } from '../../helpers/ticketShareRules';

const TicketCarousel = ({
  tickets,
  isLoading,
  onHolderSaved,
}: {
  tickets: OrderTicket[];
  isLoading: boolean;
  // Left out on a recipient's shared order: no holder sheet, so the lock shows without "Fill in details" (D16)
  onHolderSaved?: () => void;
}) => {
  const t = useT();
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
          isHighlighted={getOwnerLabel(ticket, shareStatus)?.kind === 'accepted'}
        />
      </CarouselIndexProvider>
    );
  };

  // Not gated on isLoading: a refetch keeps the stored tickets, so the banner stays while a save refetches.
  const banner =
    onHolderSaved && hasHolderPending(tickets) ? (
      <View style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
        <WarningBanner
          title={t('Your tickets are almost ready')}
          text={t('Fill in the holder details and your tickets will be ready right away.')}
        />
      </View>
    ) : null;
  const withHolderSheet = (children: React.ReactNode) =>
    onHolderSaved ? <HolderSheetProvider onSaved={onHolderSaved}>{children}</HolderSheetProvider> : <>{children}</>;

  if (isLoading) {
    return withHolderSheet(
      <>
        {banner}
        <CarouselSkeleton />
      </>,
    );
  }

  if (!tickets || tickets.length === 0) {
    return withHolderSheet(null);
  }

  const HeaderComponent = <TicketTitle totalTickets={tickets.length} currentTicket={currentTicket} />;

  return withHolderSheet(
    <>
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
    </>,
  );
};

export default TicketCarousel;
