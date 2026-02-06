import { useT } from '@transifex/react';
import { StyleSheet, Text, View } from 'react-native';

import { useOrdersStore } from '@store';

import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { MoreIcons } from '@components/icons';
import { OrderTicket } from 'types/orderDetails';

const DelayedTicketDeliveryWarning = ({ isLoading = true }: { isLoading: boolean }) => {
  const t = useT();
  const hasUndeliveredTicket = useOrdersStore().orderTickets?.some((ticket: OrderTicket) => ticket.barcode === '');

  if (!hasUndeliveredTicket || isLoading) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.warningContainer}>
        <View style={{ height: 24, width: 24, justifyContent: 'center' }}>
          <MoreIcons name={'c-check-4'} color={Theme.colors.purple[700]} size={13} />
        </View>
        <View>
          <Text style={styles.semiboldText}>{t('Delayed Ticket Delivery')}</Text>
          <Spacer spacing={4} />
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
    paddingRight: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.purple[500],
  },
  payContainer: {
    padding: 8,
    borderRadius: 8,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  buttonText: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
  normalText: {
    flex: 1,
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  purpleText: {
    flex: 1,
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  greyText: {
    flex: 1,
    color: Theme.colors.darkBlue[300],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default DelayedTicketDeliveryWarning;
