import { useT } from '@transifex/react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import Spacer from '@components/Spacer';
import ShareTicketCard from './ShareTicketCard';
import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';
import { OrderTicket } from '../../types/orderDetails';

interface ReleaseSeatTicketStepProps {
  tickets: OrderTicket[];
  selectedTickets: number[];
  onTicketPress: (ticketId: number | 'all') => void;
}

const ReleaseSeatTicketStep = ({ tickets, selectedTickets, onTicketPress }: ReleaseSeatTicketStepProps) => {
  const t = useT();

  return (
    <>
      <View style={styles.breadcrumb}>
        <Text style={styles.breadcrumbActive}>{t('Season tickets')}</Text>
        <Spacer spacing={4} horizontal />
        <MoreIcons name="chevron-right" color={Theme.colors.darkBlue[200]} size={20} />
        <Spacer spacing={4} horizontal />
        <Text style={styles.breadcrumbInactive}>{t('Events')}</Text>
      </View>
      {tickets.length > 1 ? (
        <>
          <Spacer spacing={16} />
          <Pressable onPress={onTicketPress.bind(null, 'all')}>
            {({ pressed }) => (
              <Text style={pressed ? styles.pressedText : styles.pressableText}>
                {selectedTickets.length === tickets.length ? t('Unselect all') : t('Select all')}
              </Text>
            )}
          </Pressable>
        </>
      ) : null}
      <Spacer spacing={16} />
      {tickets.map((ticket) => (
        <ShareTicketCard
          key={ticket.id}
          ticket={ticket}
          selectedTickets={selectedTickets}
          onPress={onTicketPress.bind(null, ticket.id)}
          mode={'tickets'}
          actionMode={'release_event'}
        />
      ))}
    </>
  );
};

const styles = StyleSheet.create({
  breadcrumb: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbActive: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  breadcrumbInactive: {
    color: Theme.colors.darkBlue[200],
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
  },
  pressableText: {
    color: Theme.colors.purple[500],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
  pressedText: {
    color: Theme.colors.purple[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    lineHeight: 16,
  },
});

export default ReleaseSeatTicketStep;
