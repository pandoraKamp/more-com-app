import { useState } from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, Pressable } from 'react-native';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import ExportTickets from './ExportTickets';
import { MoreIcons } from '@components/icons';
import DrawerContent from './DrawerContent';
import ReleaseSeat from './ReleaseSeat';
import CancelTickets from './CancelTickets';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { hasHolderPending, isHolderPending } from './helpers/holderPending';

const MODES = {
  SHARE_TICKETS: 'share_tickets',
  SHARE_PRODUCTS: 'share_products',
  CANCEL_TICKETS: 'cancel_tickets',
  RELEASE_SEAT: 'release_seat',
} as const;

const ManageOrderOption = ({ label, icon, onPress }: { label: string; icon: string; onPress: () => void }) => {
  return (
    <>
      <Pressable style={({ pressed }) => [styles.simpleRow, pressed && styles.pressed]} onPress={onPress}>
        <MoreIcons name={icon} color={Theme.colors.darkBlue[900]} size={24} />
        <Spacer spacing={4} horizontal />
        <Text style={styles.normalText}>{label}</Text>
      </Pressable>
      <Spacer spacing={4} />
    </>
  );
};

/** Which options the Manage your order drawer offers; also tells the row that opens it whether it would be empty. */
export const useManageOrderOptions = (): {
  showShareTickets: boolean;
  showShareProducts: boolean;
  showReleaseSeat: boolean;
} => {
  const isCompleted = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.COMPLETED;
  const isReleaseSeatAllowed = useOrdersStore()?.orderDetails?.isReleaseSeatAllowed ?? false;
  const hasProducts = (useOrdersStore()?.orderDetails?.productsCount ?? 0) > 0;
  const hasTickets = (useOrdersStore()?.orderDetails?.ticketsCount ?? 0) > 0;
  const hasDelayedTicketDelivery =
    useOrdersStore((state) => state.orderTickets?.some((ticket) => !ticket.isDeliveryAllowed)) ?? false;
  // Without a pending ticket this is always true, so every other order keeps today's behaviour.
  const hasReadyTicket = useOrdersStore(
    (s) =>
      !hasHolderPending(s.orderTickets) ||
      s.orderTickets.some((ticket) => !isHolderPending(ticket) && ticket.status !== ORDER_STATUS.CANCELLED),
  );

  return {
    showShareTickets: isCompleted && !hasDelayedTicketDelivery && hasTickets && hasReadyTicket,
    showShareProducts: hasProducts,
    showReleaseSeat: isReleaseSeatAllowed,
  };
};

const ManageOrder = ({ onClose }: { onClose: () => void }) => {
  const t = useT();
  const { showShareTickets, showShareProducts, showReleaseSeat } = useManageOrderOptions();
  const canCancel = useOrdersStore()?.orderDetails?.allowCancel ?? false;
  const productsCount = useOrdersStore()?.orderDetails?.productsCount ?? 0;
  const ticketsCount = useOrdersStore()?.orderDetails?.ticketsCount ?? 0;
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  // On a pending order the title counts what Share lists: the ready, not cancelled tickets.
  const shareableTicketsCount = useOrdersStore((s) =>
    hasHolderPending(s.orderTickets)
      ? s.orderTickets.filter((ticket) => !isHolderPending(ticket) && ticket.status !== ORDER_STATUS.CANCELLED).length
      : null,
  );
  const ticketsTitle = (shareableTicketsCount ?? ticketsCount) > 1 ? t('Share tickets separately') : t('Share ticket');
  const productsTitle = productsCount > 1 ? t('Share products separately') : t('Share product');

  return !selectedMode ? (
    <DrawerContent title={t('Manage your order')}>
      {showShareTickets ? (
        <ManageOrderOption label={ticketsTitle} icon={'export'} onPress={() => setSelectedMode(MODES.SHARE_TICKETS)} />
      ) : null}
      {showShareProducts ? (
        <ManageOrderOption
          label={productsTitle}
          icon={'export'}
          onPress={() => setSelectedMode(MODES.SHARE_PRODUCTS)}
        />
      ) : null}
      {/* {canCancel ? (
        <ManageOrderOption
          label={t('Cancel tickets')}
          icon={'x-circle'}
          onPress={() => setSelectedMode(MODES.CANCEL_TICKETS)}
        />
      ) : null} */}
      {showReleaseSeat ? (
        <ManageOrderOption
          label={t('Release seat')}
          icon={'release'}
          onPress={() => setSelectedMode(MODES.RELEASE_SEAT)}
        />
      ) : null}
    </DrawerContent>
  ) : selectedMode === MODES.SHARE_TICKETS ? (
    <ExportTickets mode={'tickets'} title={ticketsTitle} onClose={onClose} />
  ) : selectedMode === MODES.SHARE_PRODUCTS ? (
    <ExportTickets mode={'products'} title={productsTitle} onClose={onClose} />
  ) : selectedMode === MODES.CANCEL_TICKETS ? (
    <CancelTickets onClose={onClose}/>
  ) : selectedMode === MODES.RELEASE_SEAT ? (
    <ReleaseSeat onClose={onClose}/>
  ) : null;
};

const styles = StyleSheet.create({
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 4,
    height: 40,
  },
  pressed: {
    backgroundColor: Theme.colors.purple[50],
    borderRadius: 8,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default ManageOrder;
