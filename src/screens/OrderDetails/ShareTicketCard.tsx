import { Pressable, StyleSheet, Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';
import dayjs from 'dayjs';
import { useT } from '@transifex/react';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import TicketDetails from './TicketDetails';
import { MoreIcons } from '@components/icons';

import { OrderTicket, SeasonEvent } from '../../types/orderDetails';
import { ORDER_STATUS } from '../../constants/orderDetails';
import ProductDetails from './ProductDetails';

import { Theme } from '@theme';

const ShareTicketCard = ({
  ticket,
  selectedTickets,
  mode,
  actionMode,
  onPress,
  isDisabled: isDisabledProp,
}: {
  ticket: OrderTicket | SeasonEvent;
  selectedTickets: (number | string)[];
  mode: 'tickets' | 'products';
  actionMode: 'cancel' | 'release_event' | 'release_ticket';
  onPress: () => void;
  isDisabled?: boolean;
}) => {
  const t = useT();
  const IMAGE_SIZE = 64;
  const t_ = ticket as any;
  const selectionKey = actionMode === 'release_ticket' ? t_.compositeId ?? ticket.id : ticket.id;
  const isSelected = selectedTickets.includes(selectionKey);
  const isCancelled = t_.status === ORDER_STATUS.CANCELLED;
  const cancelBy = dayjs(t_.cancelUntil)?.format('DD MMM') || '';
  const refundAmount = t_.refundAmount ||t_.price || '';
  const isReleased = actionMode === 'release_ticket' && t_.releaseState === 0;
  const isDisabled =
    isDisabledProp ??
    ((actionMode === 'cancel' && isCancelled) || (actionMode === 'release_ticket' && t_.releaseState !== 1));
  const hasTitle = actionMode === 'cancel' || actionMode === 'release_event' || actionMode === 'release_ticket';
  const hasZone = actionMode !== 'cancel' && actionMode !== 'release_event' && actionMode !== 'release_ticket';
  const hasDate = actionMode === 'release_event' || actionMode === 'release_ticket';
  const hasPrice = actionMode !== 'release_event' && actionMode !== 'release_ticket';

  return (
    <>
      <Pressable style={[styles.simpleRow]} onPress={onPress} disabled={actionMode === 'cancel' && isCancelled}>
        <MoreIcons
          name={isSelected ? 'checkbox-true' : 'checkbox-false'}
          color={isSelected ? Theme.colors.purple[500] : isDisabled ? Theme.colors.grey[400] : Theme.colors.grey[600]}
          size={20}
        />
        {actionMode !== 'release_ticket' && actionMode !== 'release_event' ? (
          <>
            <Spacer spacing={8} horizontal />
            <FastImage
              source={{ uri: t_.imageUrl }}
              style={{ width: IMAGE_SIZE, height: IMAGE_SIZE, borderRadius: 8 }}
            />
          </>
        ) : null}
        <Spacer spacing={16} horizontal />
        <View style={styles.ticketDetailsContainer}>
          {mode === 'tickets' ? (
            <TicketDetails
              ticket={t_ as OrderTicket}
              isDisabled={isDisabled}
              hasTitle={hasTitle}
              hasZone={hasZone}
              hasDate={hasDate}
              hasPrice={hasPrice}
            />
          ) : (
            <ProductDetails product={t_} />
          )}
          {actionMode === 'release_ticket' && !isReleased && !isDisabled ? (
            <>
              <Spacer spacing={8} />
              <View style={styles.wrappingRow}>
                <View style={styles.cancelByContainer}>
                  <Text style={styles.captionText}>{`${t('Release by')} ${t_?.releaseBy}`}</Text>
                </View>
                {t_?.refundAmount ? (
                  <View style={styles.refundContainer}>
                    <Text style={styles.refundText}>{t(`Refund amount: ${refundAmount}€`)}</Text>
                  </View>
                ) : (
                  <View style={styles.noRefundContainer}>
                    <Text style={styles.captionText}>{t('Non-refundable')}</Text>
                  </View>
                )}
              </View>
            </>
          ) : null}
          {actionMode === 'release_ticket' && isReleased ? (
            <>
              <Spacer spacing={8} />
              <View style={styles.wrappingRow}>
                <View style={styles.cancelledContainer}>
                  <MoreIcons name="check" color={Theme.colors.darkBlue[900]} size={16} />
                  <Text style={styles.captionText}>{t('Released')}</Text>
                </View>
                {t_?.refundAmount ? (
                  <View style={styles.refundContainer}>
                    <Text style={styles.refundText}>{t(`Refund amount: ${refundAmount}`)}</Text>
                  </View>
                ) : (
                  <View style={styles.noRefundContainer}>
                    <Text style={styles.captionText}>{t('Non-refundable')}</Text>
                  </View>
                )}
              </View>
            </>
          ) : null}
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
                  <Text style={styles.captionText}>{t('Non-refundable')}</Text>
                </View>
              </View>
            </>
          ) : null}
          {!isReleased && isDisabled ? (
            <>
              <Spacer spacing={8} />
              <View style={styles.wrappingRow}>
                <View style={styles.disabledContainer}>
                  <Text style={styles.captionText}>{t('Unavailable')}</Text>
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
  disabledContainer: {
    backgroundColor: Theme.colors.grey[500],
    borderRadius: 24,
    paddingVertical: 2,
    paddingHorizontal: 8,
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
