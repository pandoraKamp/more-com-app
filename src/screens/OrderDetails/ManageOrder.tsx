import { ReactElement, useState } from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, Text, Pressable } from 'react-native';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';
import ExportTickets from './ExportTickets';
import { MoreIcons } from '@components/icons';
import SendTicketsIcon from '@components/icons/SendTicketsIcon';
import DownloadTicketsIcon from '@components/icons/DownloadTicketsIcon';
import DrawerContent from './DrawerContent';
import ReleaseSeat from './ReleaseSeat';
import CancelTickets from './CancelTickets';
import SendTicketsFlow from './sendTickets/SendTicketsFlow';
import ManageOrderSkeleton from './sendTickets/ManageOrderSkeleton';
import { useShareStatusLoading, useShareStatusValue } from './sendTickets/useShareStatus';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { hasHolderPending, isHolderPending } from './helpers/holderPending';
import { isShareTicketsEnabled } from '../../helpers/shareTicketsFlag';
import { canOfferSendTickets } from '../../helpers/ticketShareRules';

const MODES = {
  SHARE_TICKETS: 'share_tickets',
  SHARE_PRODUCTS: 'share_products',
  SEND_TICKETS: 'send_tickets',
  CANCEL_TICKETS: 'cancel_tickets',
  RELEASE_SEAT: 'release_seat',
} as const;

interface ManageOrderOptionProps {
  label: string;
  // A MoreIcons glyph name, or an icon element the font lacks
  icon: string | ReactElement;
  onPress: () => void;
}

const ManageOrderOption = ({ label, icon, onPress }: ManageOrderOptionProps) => {
  return (
    <>
      <Pressable style={({ pressed }) => [styles.simpleRow, pressed && styles.pressed]} onPress={onPress}>
        {typeof icon === 'string' ? <MoreIcons name={icon} color={Theme.colors.darkBlue[900]} size={24} /> : icon}
        <Spacer spacing={4} horizontal />
        <Text style={styles.normalText}>{label}</Text>
      </Pressable>
      <Spacer spacing={4} />
    </>
  );
};

/** Send tickets is on offer while the flag is on and the share status allows it, guests included (D6). */
const useCanSendTickets = (): boolean => {
  const status = useShareStatusValue();
  return isShareTicketsEnabled() && canOfferSendTickets(status);
};

const SendTicketsOption = ({ onSelect }: { onSelect: (mode: string) => void }) => {
  const t = useT();
  return (
    <ManageOrderOption
      label={t('Send tickets')}
      icon={<SendTicketsIcon color={Theme.colors.darkBlue[900]} />}
      onPress={() => onSelect(MODES.SEND_TICKETS)}
    />
  );
};

interface ManageOrderProps {
  onClose: () => void;
  // The owner row shows for Send tickets alone (D6)
  shareOnly?: boolean;
  // A recipient's shared order: the tickets PDF alone (D9)
  shareId?: string;
}

/**
 * Which owner rows the full menu offers, read from the order on screen; the Manage your order row also reads it, so
 * it never opens an empty menu.
 */
export const useManageOrderRows = () => {
  const isCompleted = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.COMPLETED;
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
    hasReadyTicket,
    showsShareTickets: isCompleted && !hasDelayedTicketDelivery && hasTickets && hasReadyTicket,
    hasProducts: (useOrdersStore()?.orderDetails?.productsCount ?? 0) > 0,
    isReleaseSeatAllowed: useOrdersStore()?.orderDetails?.isReleaseSeatAllowed ?? false,
    canSendTickets: useCanSendTickets(),
  };
};

interface ManageOrderMenuProps {
  shareOnly: boolean;
  shareId?: string;
  ticketsTitle: string;
  productsTitle: string;
  onSelect: (mode: string) => void;
}

const ManageOrderMenu = ({ shareOnly, shareId, ticketsTitle, productsTitle, onSelect }: ManageOrderMenuProps) => {
  const t = useT();
  const { showsShareTickets, hasProducts, isReleaseSeatAllowed, canSendTickets } = useManageOrderRows();
  const isStatusLoading = useShareStatusLoading();
  const isFullMenu = !shareOnly && !shareId;

  if (isFullMenu && isStatusLoading) {
    // The rows the menu shows once loaded, plus Send tickets
    return (
      <ManageOrderSkeleton rows={[showsShareTickets, hasProducts, isReleaseSeatAllowed].filter(Boolean).length + 1} />
    );
  }
  return (
    <DrawerContent title={t('Manage your order')}>
      {/* Send tickets always leads, Share product(s) is always second to last and Download ticket(s) always last */}
      {shareOnly || (isFullMenu && canSendTickets) ? <SendTicketsOption onSelect={onSelect} /> : null}
      {/* A "Cancel tickets" row (MODES.CANCEL_TICKETS, icon 'x-circle', when orderDetails.allowCancel) is switched off. */}
      {isFullMenu && isReleaseSeatAllowed ? (
        <ManageOrderOption label={t('Release seat')} icon={'release'} onPress={() => onSelect(MODES.RELEASE_SEAT)} />
      ) : null}
      {isFullMenu && hasProducts ? (
        <ManageOrderOption label={productsTitle} icon={'export'} onPress={() => onSelect(MODES.SHARE_PRODUCTS)} />
      ) : null}
      {shareId || (isFullMenu && showsShareTickets) ? (
        <ManageOrderOption
          label={ticketsTitle}
          icon={<DownloadTicketsIcon color={Theme.colors.darkBlue[900]} />}
          onPress={() => onSelect(MODES.SHARE_TICKETS)}
        />
      ) : null}
    </DrawerContent>
  );
};

const ManageOrder = ({ onClose, shareOnly = false, shareId }: ManageOrderProps) => {
  const t = useT();
  const productsCount = useOrdersStore()?.orderDetails?.productsCount ?? 0;
  const ticketsCount = useOrdersStore()?.orderDetails?.ticketsCount ?? 0;
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  // On a pending order the title counts what Share lists: the ready, not cancelled tickets.
  const shareableTicketsCount = useOrdersStore((s) =>
    hasHolderPending(s.orderTickets)
      ? s.orderTickets.filter((ticket) => !isHolderPending(ticket) && ticket.status !== ORDER_STATUS.CANCELLED).length
      : null,
  );
  const ticketsTitle = (shareableTicketsCount ?? ticketsCount) > 1 ? t('Download tickets') : t('Download ticket');
  const productsTitle = productsCount > 1 ? t('Share products separately') : t('Share product');

  return !selectedMode ? (
    <ManageOrderMenu
      shareOnly={shareOnly}
      shareId={shareId}
      ticketsTitle={ticketsTitle}
      productsTitle={productsTitle}
      onSelect={setSelectedMode}
    />
  ) : selectedMode === MODES.SHARE_TICKETS ? (
    <ExportTickets mode={'tickets'} title={ticketsTitle} onClose={onClose} shareId={shareId} />
  ) : selectedMode === MODES.SHARE_PRODUCTS ? (
    <ExportTickets mode={'products'} title={productsTitle} onClose={onClose} />
  ) : selectedMode === MODES.SEND_TICKETS ? (
    <SendTicketsFlow onClose={onClose} />
  ) : selectedMode === MODES.CANCEL_TICKETS ? (
    <CancelTickets onClose={onClose} />
  ) : selectedMode === MODES.RELEASE_SEAT ? (
    <ReleaseSeat onClose={onClose} />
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
