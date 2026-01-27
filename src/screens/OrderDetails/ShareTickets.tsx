import { useState } from 'react';
import { useT } from '@transifex/react';
import Toast from 'react-native-toast-message';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useOrdersStore } from '@store';
import { downloadAndShareTickets } from '@utils/pdfHelpers';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import ShareTicketCard from './ShareTicketCard';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { OrderDetailsToastTypes } from '../../constants/toast';

const ShareTickets = ({ onClose }: { onClose: () => void }) => {
  const t = useT();
  const tickets = useOrdersStore()?.orderTickets ?? [];
  const [selectedTickets, setSelectedTickets] = useState<Number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const orderDetails = useOrdersStore()?.orderDetails;

  const handleTicketPress = (ticketId: Number) => {
    if (selectedTickets.includes(ticketId)) {
      setSelectedTickets(selectedTickets.filter((id) => id !== ticketId));
    } else {
      setSelectedTickets([...selectedTickets, ticketId]);
    }
  };

  const handleShare = async () => {
    setIsLoading(true);

    try {
      const contentId = tickets[0]?.contentId || '';
      const travelBaseUrl = orderDetails.travelBaseUrl;

      // Convert Number[] to number[] for the helper functions
      const selectedIds = selectedTickets.join();
      const printAll = selectedTickets.length === tickets.length;

      await downloadAndShareTickets(contentId, travelBaseUrl, selectedIds, printAll);
    } catch (error) {
      onClose();
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <ScrollView
        contentContainerStyle={[styles.scrollView, { minHeight: useWindowDimensions().height }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.semiboldText}>{t('Share tickets separately')}</Text>
        <Spacer spacing={24} />
        {tickets.map((ticket) => {
          if (ticket.status === ORDER_STATUS.CANCELLED) {
            return null;
          }
          return (
            <ShareTicketCard
              key={ticket.id}
              ticket={ticket}
              selectedTickets={selectedTickets}
              onPress={handleTicketPress.bind(null, ticket.id)}
            />
          );
        })}
      </ScrollView>
      <View style={styles.buttonContainer}>
        <PrimaryButton
          primaryLabel={t('Share')}
          onPress={handleShare}
          isDisabled={selectedTickets.length === 0}
          isLoading={isLoading}
        />
        <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flexGrow: 1,
  },
  buttonContainer: {
    paddingTop: 16,
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
  },
});

export default ShareTickets;
