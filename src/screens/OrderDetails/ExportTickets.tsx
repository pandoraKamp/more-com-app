import { useState } from 'react';
import { useT } from '@transifex/react';
import { Pressable, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { useOrdersStore } from '@store';
import { downloadAndShareTickets, downloadAndShareProducts } from '@utils/pdfHelpers';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import ShareTicketCard from './ShareTicketCard';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const ExportTickets = ({
  mode,
  title,
  onClose,
}: {
  mode: 'tickets' | 'products';
  title: string;
  onClose: () => void;
}) => {
  const t = useT();
  const tickets = useOrdersStore()?.orderTickets ?? [];
  const products = useOrdersStore()?.orderProducts ?? [];
  const orderDetails = useOrdersStore()?.orderDetails;
  const [selectedTickets, setSelectedTickets] = useState<Number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const itemsToDisplay =
    mode === 'tickets'
      ? tickets.filter((ticket) => ticket.status !== ORDER_STATUS.CANCELLED)
      : products.filter((product) => product.status !== ORDER_STATUS.CANCELLED);

  const handleTicketPress = (ticketId: Number | 'all') => {
    if (ticketId === 'all') {
      if (selectedTickets.length === itemsToDisplay.length) {
        setSelectedTickets([]);
        return;
      }
      setSelectedTickets(itemsToDisplay.map((item) => item.id));
      return;
    }
    if (selectedTickets.includes(ticketId)) {
      setSelectedTickets(selectedTickets.filter((id) => id !== ticketId));
    } else {
      setSelectedTickets([...selectedTickets, ticketId]);
    }
  };

  const handlePrint = async () => {
    if (!orderDetails) {
      return;
    }

    setIsLoading(true);

    try {
      const contentId = mode === 'tickets' ? tickets[0]?.contentId : products[0]?.contentId;
      const travelBaseUrl = orderDetails.travelBaseUrl;
      const tellerBaseUrl = orderDetails.tellerBaseUrl;
      const selectedIds = selectedTickets.join();
      const printAll = selectedTickets.length === itemsToDisplay.length;

      let wasShared = false;
      if (mode === 'tickets') {
        wasShared = await downloadAndShareTickets(contentId, travelBaseUrl, selectedIds, printAll);
      } else if (mode === 'products') {
        wasShared = await downloadAndShareProducts(contentId, tellerBaseUrl, selectedIds, printAll);
      }

      setIsLoading(false);
      onClose();
      if (wasShared) {
        Toast.show({
          ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
          text1: mode === 'tickets' ? t('Tickets shared successfully') : t('Products shared successfully'),
        });
      }
    } catch (error) {
      setIsLoading(false);
      onClose();
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  };

  return (
    <>
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[0]}>
        <View style={styles.stickyHeader}>
          <Text style={styles.semiboldText}>{title}</Text>
          <Spacer spacing={16} />
        </View>
        {itemsToDisplay?.length > 1 ? (
          <>
            <Pressable onPress={handleTicketPress.bind(null, 'all')}>
              {({ pressed }) => (
                <Text style={pressed ? styles.pressedText : styles.pressableText}>
                  {selectedTickets.length === itemsToDisplay.length ? t('Unselect all') : t('Select all')}
                </Text>
              )}
            </Pressable>
            <Spacer spacing={24} />
          </>
        ) : null}
        {itemsToDisplay.map((item) => {
          if (item.status === ORDER_STATUS.CANCELLED) {
            return null;
          }
          return (
            <ShareTicketCard
              key={item.id}
              ticket={item}
              mode={mode}
              selectedTickets={selectedTickets}
              onPress={handleTicketPress.bind(null, item.id)}
            />
          );
        })}
      </ScrollView>
      <View style={styles.buttonContainer}>
        <PrimaryButton
          primaryLabel={t('Share')}
          onPress={handlePrint}
          isDisabled={selectedTickets.length === 0 || isLoading}
          isLoading={isLoading}
        />
        <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  stickyHeader: {
    backgroundColor: Theme.colors.white,
  },
  buttonContainer: {
    paddingTop: 16,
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
  sectionContainer: {
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[500],
  },
});

export default ExportTickets;
