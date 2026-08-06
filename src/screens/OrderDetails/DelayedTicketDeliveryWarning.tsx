import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';
import { OrderTicket } from 'types/orderDetails';

const DelayedTicketDeliveryWarning = ({ isLoading = true }: { isLoading: boolean }) => {
  const t = useT();
  const hasUndeliveredTicket = useOrdersStore().orderTickets?.some((ticket: OrderTicket) => !ticket.isDeliveryAllowed);

  if (!hasUndeliveredTicket || isLoading) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.warningContainer}>
        <MoreIcons name={'info_fullfil'} color={Theme.colors.purple[700]} size={24} />
        <Spacer spacing={6} horizontal />
        <View style={styles.textContainer}>
          <Text style={styles.semiboldText}>{t('Delayed Ticket Delivery')}</Text>
          <Text style={styles.normalText}>{t('You will get your tickets before the event starts.')}</Text>
        </View>
      </View>
      <Spacer spacing={16} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  warningContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: Theme.colors.purple[50],
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.purple[500],
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  textContainer: {
    flexShrink: 1,
  },
});

export default DelayedTicketDeliveryWarning;
