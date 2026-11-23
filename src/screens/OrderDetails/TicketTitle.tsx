import { StyleSheet, Text, View } from 'react-native';
import { useT } from '@transifex/react';

import { useOrdersStore } from '@store';

import { MoreIcons } from '@components/icons';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { OrderTicket } from '../../types/orderDetails';
import { isHolderPending } from './helpers/holderPending';

const TicketTitle = ({ totalTickets, currentTicket }: { totalTickets: number; currentTicket: number }) => {
  const t = useT();
  const cancelledTicketsCount = useOrdersStore()?.orderDetails?.cancelledTicketsCount || 0;
  const isCancelled = useOrdersStore()?.orderDetails?.status === ORDER_STATUS.CANCELLED;
  const tickets = useOrdersStore()?.orderTickets || [];
  const isGovWalletEnabled = useOrdersStore()?.orderDetails?.isGovWalletEnabled ?? false;
  const activeTickets = tickets.filter(
    (ticket: OrderTicket) =>
      ticket.status !== ORDER_STATUS.CANCELLED &&
      ticket.status !== ORDER_STATUS.PENDING
  );
  const pendingGovTickets = activeTickets.filter(
    (ticket: OrderTicket) => ticket.govStatus === ORDER_STATUS.PENDING && !ticket.govShowBarcode,
  ).length;
  const hasCancelledTickets = !isCancelled && cancelledTicketsCount > 0;
  const showPendingGovInfo = isGovWalletEnabled && pendingGovTickets > 0 && !isCancelled;
  const totalActiveTickets = activeTickets.length;

  const showHolderTag = isHolderPending(tickets[currentTicket - 1]);

  const cancelledBadge = hasCancelledTickets ? (
    <View style={styles.cancelledContainer}>
      <Text style={styles.cancelledText}>
        {cancelledTicketsCount === 1
          ? `${cancelledTicketsCount} ${t('cancelled ticket')}`
          : `${cancelledTicketsCount} ${t('cancelled tickets')}`}
      </Text>
    </View>
  ) : null;
  const govText = showPendingGovInfo ? (
    <View style={styles.simpleRow}>
      <MoreIcons name={'clock'} size={24} color={Theme.colors.orange[500]} />
      <Spacer spacing={4} horizontal />
      <Text style={styles.pendingGovText}>
        {pendingGovTickets === 1
          ? `${pendingGovTickets}/${totalActiveTickets} ${t('requires verification')}`
          : `${pendingGovTickets}/${totalActiveTickets} ${t('require verification')}`}
      </Text>
    </View>
  ) : null;
  // The holder tag takes the first row's right slot, so the badge and the gov text both move to the second row.
  const firstRowRight = showHolderTag ? (
    <View style={styles.holderTag}>
      <Text style={styles.holderTagText}>{t('Holder details needed')}</Text>
    </View>
  ) : hasCancelledTickets ? (
    cancelledBadge
  ) : (
    govText
  );
  const secondRowBadge = showHolderTag ? cancelledBadge : null;
  const secondRowGov = showHolderTag || hasCancelledTickets ? govText : null;

  return (
    <View style={{ paddingHorizontal: 16 }}>
      <View style={[styles.simpleRow, { justifyContent: 'space-between' }]}>
        <View style={styles.simpleRow}>
          <MoreIcons name={'profile-ticket'} size={24} color={Theme.colors.darkBlue[900]} />
          <Spacer spacing={4} horizontal />
          <Text style={styles.ticketText}>
            {t('Tickets')} ({currentTicket}/{totalTickets})
          </Text>
        </View>
        {firstRowRight}
      </View>
      {secondRowBadge || secondRowGov ? (
        <View style={[styles.simpleRow, { marginTop: 2, flexWrap: 'wrap' }]}>
          {secondRowBadge}
          {secondRowBadge && secondRowGov ? <Spacer spacing={4} horizontal /> : null}
          {secondRowGov}
        </View>
      ) : null}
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
    backgroundColor: Theme.colors.orange[100],
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  holderTagText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.orange[900],
  },
  pendingGovText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.orange[500],
  },
});

export default TicketTitle;
