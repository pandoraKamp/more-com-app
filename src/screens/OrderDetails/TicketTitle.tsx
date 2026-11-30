import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useOrdersStore } from '@store';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';
import ShareLabel from './sendTickets/ShareLabel';
import { useShareStatusValue } from './sendTickets/useShareStatus';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { OrderTicket } from '../../types/orderDetails';
import { TICKET_LABEL_COLORS, getTicketLabel } from './helpers/ticketLabel';

const CancelledBadge = ({ count }: { count: number }) => {
  const t = useT();
  return (
    <View style={styles.cancelledContainer}>
      <Text style={styles.cancelledText}>
        {count === 1 ? `${count} ${t('cancelled ticket')}` : `${count} ${t('cancelled tickets')}`}
      </Text>
    </View>
  );
};

const PendingGovNote = ({ pending, total }: { pending: number; total: number }) => {
  const t = useT();
  return (
    <View style={styles.simpleRow}>
      <MoreIcons name={'clock'} size={24} color={Theme.colors.orange[500]} />
      <Spacer spacing={4} horizontal />
      <Text style={styles.pendingGovText}>
        {pending === 1
          ? `${pending}/${total} ${t('requires verification')}`
          : `${pending}/${total} ${t('require verification')}`}
      </Text>
    </View>
  );
};

/** The holder pill: the ticket header and Send tickets step 2 (S6). */
export const HolderTag = () => {
  const t = useT();
  return (
    <View style={styles.holderTag}>
      <Text style={styles.holderTagText} numberOfLines={1}>
        {t('Holder details needed')}
      </Text>
    </View>
  );
};

const TicketTitle = ({ totalTickets, currentTicket }: { totalTickets: number; currentTicket: number }) => {
  const t = useT();
  const cancelledTicketsCount = useOrdersStore()?.orderDetails?.cancelledTicketsCount || 0;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const tickets = useOrdersStore()?.orderTickets || [];
  const isGovWalletEnabled = useOrdersStore()?.orderDetails?.isGovWalletEnabled ?? false;
  const activeTickets = tickets.filter(
    (ticket: OrderTicket) => ticket.status !== ORDER_STATUS.CANCELLED && ticket.status !== ORDER_STATUS.PENDING,
  );
  const pendingGovTickets = activeTickets.filter(
    (ticket: OrderTicket) => ticket.govStatus === ORDER_STATUS.PENDING && !ticket.govShowBarcode,
  ).length;
  const hasCancelledTickets = !isCancelled && cancelledTicketsCount > 0;
  const showPendingGovInfo = isGovWalletEnabled && pendingGovTickets > 0 && !isCancelled;
  const totalActiveTickets = activeTickets.length;
  const label = getTicketLabel(tickets[currentTicket - 1], useShareStatusValue());
  // The first item takes the first row's right slot; a share or holder label pushes the badge and the note to row 2
  // (D7). A share label wins over the holder tag (D16).
  const [rightSlot, ...secondRow] = [
    label?.kind === 'holder' ? <HolderTag key="holder" /> : label ? <ShareLabel key="share" {...label} /> : null,
    hasCancelledTickets ? <CancelledBadge key="cancelled" count={cancelledTicketsCount} /> : null,
    showPendingGovInfo ? <PendingGovNote key="gov" pending={pendingGovTickets} total={totalActiveTickets} /> : null,
  ].filter(Boolean);

  return (
    <View style={styles.wrapper}>
      <View style={[styles.simpleRow, styles.firstRow]}>
        <View style={styles.simpleRow}>
          <MoreIcons name={'profile-ticket'} size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.ticketText}>
            {t('Tickets')} ({currentTicket}/{totalTickets})
          </Text>
        </View>
        {rightSlot}
      </View>
      {secondRow.length > 0 ? <View style={styles.secondRow}>{secondRow}</View> : null}
    </View>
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
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wrapper: {
    paddingHorizontal: 16,
  },
  firstRow: {
    justifyContent: 'space-between',
    gap: 8,
  },
  secondRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  ticketTitle: {
    flex: 1,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  cancelledContainer: {
    backgroundColor: Theme.colors.red[500],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  cancelledText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.white,
  },
  holderTag: {
    flexShrink: 1,
    backgroundColor: TICKET_LABEL_COLORS.holder.background,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  holderTagText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: TICKET_LABEL_COLORS.holder.text,
  },
  pendingGovText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.orange[500],
  },
});

export default TicketTitle;
