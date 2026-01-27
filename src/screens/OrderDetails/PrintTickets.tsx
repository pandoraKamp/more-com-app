import { useState } from 'react';
import { useT } from '@transifex/react';
import { Pressable } from 'react-native-gesture-handler';
import { Platform, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Toast from 'react-native-toast-message';

import { useOrdersStore } from '@store';
import { downloadAndPrintTickets, downloadAndPrintProducts } from '@utils/pdfHelpers';

import Spacer from '@components/Spacer';
import { PrimaryButton } from '@components/buttons';
import ShareTicketCard from './ShareTicketCard';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const PrintTickets = ({ mode, onClose }: { mode: 'tickets' | 'products'; onClose: () => void }) => {
  const t = useT();
  const tickets = useOrdersStore()?.orderTickets ?? [];
  const products = useOrdersStore()?.orderProducts ?? [];
  const orderDetails = useOrdersStore()?.orderDetails;
  const [selectedTickets, setSelectedTickets] = useState<Number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const itemsToDisplay = mode === 'tickets' ? tickets : products;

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

      if (mode === 'tickets') {
        await downloadAndPrintTickets(contentId, travelBaseUrl, selectedIds, printAll);
      } else if (mode === 'products') {
        await downloadAndPrintProducts(contentId, tellerBaseUrl, selectedIds, printAll);
      }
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
        <Text style={styles.semiboldText}>{t('Print your ' + mode)}</Text>
        <Spacer spacing={16} />
        {itemsToDisplay?.length > 1 ? (
          <Pressable onPress={handleTicketPress.bind(null, 'all')}>
            {({ pressed }) => (
              <Text style={pressed ? styles.pressedText : styles.pressableText}>
                {selectedTickets.length === itemsToDisplay.length ? t('Unselect all') : t('Select all')}
              </Text>
            )}
          </Pressable>
        ) : null}
        <Spacer spacing={24} />
        {itemsToDisplay.map((item) => {
          if (item.status === ORDER_STATUS.CANCELLED) {
            return null;
          }
          return (
            <ShareTicketCard
              key={item.id}
              ticket={item}
              selectedTickets={selectedTickets}
              onPress={handleTicketPress.bind(null, item.id)}
            />
          );
        })}
      </ScrollView>
      <View style={styles.buttonContainer}>
        <PrimaryButton
          primaryLabel={t('Print ' + mode)}
          onPress={handlePrint}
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
  scrollContent: {
    paddingBottom: 16,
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

export default PrintTickets;
