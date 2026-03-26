import { Pressable, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import dayjs from 'dayjs';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import TicketDetails from './TicketDetails';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';
import ProductDetails from './ProductDetails';

const ShareTicketCard = ({
  ticket,
  selectedTickets,
  mode,
  actionMode,
  onPress,
}: {
  ticket: OrderTicket;
  selectedTickets: Number[];
  mode: 'tickets' | 'products';
  actionMode: 'cancel' | 'release';
  onPress: () => void;
}) => {
  const t = useT();
  const IMAGE_SIZE = 64;
  const isSelected = selectedTickets.includes(ticket.id);
  const isCancelled = ticket.status === ORDER_STATUS.CANCELLED;
  const cancelBy = dayjs(ticket.cancelUntil)?.format('DD MMM') || '';
  const refundAmount = ticket.price || '';
  const isDisabled = actionMode === 'cancel' && isCancelled;

  return (
    <>
      <Pressable style={[styles.simpleRow]} onPress={onPress} disabled={actionMode === 'cancel' && isCancelled}>
        <MoreIcons
          name={isSelected ? 'checkbox-true' : 'checkbox-false'}
          color={isSelected ? Theme.colors.purple[500] : isDisabled ? Theme.colors.grey[400] : Theme.colors.grey[600]}
          size={20}
        />
        {actionMode !== 'release' ? (
          <>
            <Spacer spacing={8} horizontal />
            <FastImage
              source={{ uri: ticket.imageUrl }}
              style={{ width: IMAGE_SIZE, height: IMAGE_SIZE, borderRadius: 8 }}
            />
          </>
        ) : null}
        <Spacer spacing={16} horizontal />
        <View style={styles.ticketDetailsContainer}>
          {mode === 'tickets' ? (
            <TicketDetails ticket={ticket} isDisabled={isDisabled} hasTitle={actionMode === 'cancel'} />
          ) : (
            <ProductDetails product={ticket} />
          )}
          {actionMode === 'cancel' && !isCancelled ? (
            <>
              <Spacer spacing={8} />
              <View style={styles.wrappingRow}>
                <View style={styles.cancelByContainer}>
                  <Text style={styles.captionText}>{t(`Cancel by ${cancelBy}`)}</Text>
                </View>
                <View style={styles.refundContainer}>
                  <Text style={styles.refundText}>{t(`Refund amount: ${refundAmount}`)}</Text>
                </View>
              </View>
            </>
          ) : null}
          {actionMode === 'cancel' && isCancelled ? (
            <>
              <Spacer spacing={8} />
              <View style={styles.wrappingRow}>
                <View style={styles.cancelledContainer}>
                  <MoreIcons name="check" color={Theme.colors.darkBlue[900]} size={16} />
                  <Text style={styles.captionText}>{t('Canceled')}</Text>
                </View>
                <View style={styles.noRefundContainer}>
                  <Text style={styles.captionText}>{t('No refund')}</Text>
                </View>
              </View>
            </>
          ) : null}
        </View>
      </Pressable>
      <Spacer spacing={16} />
      <Divider />
      <Spacer spacing={16} />
    </>
  );
};

const styles = StyleSheet.create({
  simpleRow: {
    flexDirection: 'row',
  },
  wrappingRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  ticketDetailsContainer: {
    flex: 1,
  },
  cancelByContainer: {
    backgroundColor: Theme.colors.yellow[300],
    borderRadius: 24,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  captionText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
  cancelledContainer: {
    backgroundColor: Theme.colors.yellow[50],
    borderRadius: 24,
    paddingVertical: 2,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  refundContainer: {
    backgroundColor: Theme.colors.orange[500],
    borderRadius: 24,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  noRefundContainer: {
    backgroundColor: Theme.colors.orange[100],
    borderRadius: 24,
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  refundText: {
    color: Theme.colors.white,
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
  },
});
export default ShareTicketCard;
