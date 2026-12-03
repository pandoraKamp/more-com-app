import { useState } from 'react';
import { useT } from '@transifex/react';
import { Pressable, Platform, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Toast from 'react-native-toast-message';
import { ScrollView } from 'react-native-gesture-handler';

import { useOrdersStore } from '@store';
import {
  downloadAndShareTickets,
  downloadAndShareProducts,
  downloadAndSaveTickets,
  downloadAndSaveProducts,
} from '@utils/pdfHelpers';
import { downloadAndSaveSharedTickets, downloadAndShareSharedTickets } from '@utils/sharedTicketFiles';

import Spacer from '@components/Spacer';
import { useSheetBottomInset } from '@components/BottomSheet';
import { PrimaryButton } from '@components/buttons';
import ShareTicketCard from './ShareTicketCard';
import SecondaryButton from '@components/buttons/SecondaryButton';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { hasHolderPending, isHolderPending } from './helpers/holderPending';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

interface ExportTicketsProps {
  mode: 'tickets' | 'products';
  title: string;
  onClose: () => void;
  // A recipient's shared order: tickets export through the share id (D9)
  shareId?: string;
}

// Never reads the order's contentId or base URL: the share id alone addresses the PDF.
const exportSharedTickets = (shareId: string, action: 'share' | 'download', selected: Number[]) => {
  const ticketIds = selected.map(String);
  return action === 'share'
    ? downloadAndShareSharedTickets(shareId, ticketIds)
    : downloadAndSaveSharedTickets(shareId, ticketIds);
};

const ExportTickets = ({ mode, title, onClose, shareId }: ExportTicketsProps) => {
  const t = useT();
  const { height: screenHeight } = useWindowDimensions();
  const bottomInset = useSheetBottomInset();
  // Bottom sheet caps content at 90% of the screen, minus its 24px top padding and the navigation bar inset under it
  const maxContainerHeight = screenHeight * 0.9 - 24 - bottomInset;
  const tickets = useOrdersStore()?.orderTickets ?? [];
  const products = useOrdersStore()?.orderProducts ?? [];
  const orderDetails = useOrdersStore()?.orderDetails;
  const [selectedTickets, setSelectedTickets] = useState<Number[]>([]);
  const [isShareLoading, setIsShareLoading] = useState(false);
  const [isDownloadLoading, setIsDownloadLoading] = useState(false);
  const itemsToDisplay =
    mode === 'tickets'
      ? tickets.filter((ticket) => ticket.status !== ORDER_STATUS.CANCELLED && !isHolderPending(ticket))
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

  const handleExport = async (action: 'share' | 'download') => {
    if (!orderDetails) return;

    setIsShareLoading(action === 'share');
    setIsDownloadLoading(action === 'download');

    try {
      let wasSuccessful: boolean;
      // Both paths export only itemsToDisplay, which leaves out holder-locked tickets (D16).
      if (shareId) {
        wasSuccessful = await exportSharedTickets(shareId, action, selectedTickets);
      } else {
        const contentId = mode === 'tickets' ? tickets[0]?.contentId : products[0]?.contentId;
        const baseUrl = mode === 'tickets' ? orderDetails.travelBaseUrl : orderDetails.tellerBaseUrl;
        const selectedIds = selectedTickets.join();
        // A pending order never requests the whole-order ticket PDF; products keep theirs.
        const exportAll =
          selectedTickets.length === itemsToDisplay.length && (mode !== 'tickets' || !hasHolderPending(tickets));

        const exportFn =
          action === 'share'
            ? mode === 'tickets'
              ? downloadAndShareTickets
              : downloadAndShareProducts
            : mode === 'tickets'
            ? downloadAndSaveTickets
            : downloadAndSaveProducts;

        wasSuccessful = await exportFn(contentId, baseUrl, selectedIds, exportAll);
      }

      setIsShareLoading(false);
      setIsDownloadLoading(false);
      onClose();
      if (wasSuccessful) {
        // Tickets offer Download alone on both platforms (iOS through the share sheet), so their toast says saved
        const toastLabel =
          mode === 'tickets'
            ? t('Tickets saved successfully')
            : action === 'download'
            ? t('Products saved successfully')
            : t('Products shared successfully');
        Toast.show({
          ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
          text1: toastLabel,
        });
      }
    } catch (error) {
      setIsShareLoading(false);
      setIsDownloadLoading(false);
      onClose();
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  };

  return (
    <View style={{ maxHeight: maxContainerHeight }}>
      <ScrollView showsVerticalScrollIndicator={false} stickyHeaderIndices={[0]} style={styles.scrollView}>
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
        {Platform.OS === 'ios' ? (
          // iOS saves through the share sheet, so its one button reads Download for tickets
          <PrimaryButton
            primaryLabel={mode === 'tickets' ? t('Download') : t('Share')}
            onPress={() => handleExport('share')}
            isDisabled={selectedTickets.length === 0 || isShareLoading}
            isLoading={isShareLoading}
          />
        ) : mode === 'tickets' ? (
          // Android saves tickets straight to the device: Download is their only button
          <PrimaryButton
            primaryLabel={t('Download')}
            onPress={() => handleExport('download')}
            isDisabled={selectedTickets.length === 0 || isDownloadLoading}
            isLoading={isDownloadLoading}
          />
        ) : (
          <>
            <PrimaryButton
              primaryLabel={t('Share')}
              onPress={() => handleExport('share')}
              isDisabled={selectedTickets.length === 0 || isShareLoading || isDownloadLoading}
              isLoading={isShareLoading}
            />
            <Spacer spacing={10} />
            <SecondaryButton
              label={t('Download')}
              onPress={() => handleExport('download')}
              isDisabled={selectedTickets.length === 0 || isDownloadLoading || isShareLoading}
              outline
            />
          </>
        )}
        <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  scrollView: {
    flexGrow: 0,
    flexShrink: 1,
  },
  stickyHeader: {
    backgroundColor: Theme.colors.white,
  },
  buttonContainer: {
    paddingTop: 16,
  },
  semiboldText: {
    color: Theme.colors.darkBlue[900],
    fontFamily: Theme.fonts.fontFamily.extrabold,
    fontSize: Theme.fonts.fontSize.body1,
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
