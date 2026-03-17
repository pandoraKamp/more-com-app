import { useEffect, useState } from 'react';
import { T, useT } from '@transifex/react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import SkeletonContent from 'react-native-skeleton-content-nonexpo';

import { useOrdersStore } from '@store';
import { downloadAndShareReceipt, getInvoicePdfUrl } from '@utils/pdfHelpers';
import { getOrderPayment } from '@api';
import { mapOrderPayment } from '../../mappings/getOrderDetails';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import AnimatedSpinner from '@components/spinners/AnimatedSpinner';

import { Theme } from '@theme';
import { OrderDetailsToastTypes } from '../../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';

const DownloadPDF = ({
  label,
  onPress,
  isPDFAvailable = true,
  isLoading = false,
}: {
  label: string;
  onPress: () => void;
  isLoading?: boolean;
  isPDFAvailable?: boolean;
}) => {
  return (
    <>
      <Pressable
        style={({ pressed }) => [styles.simpleRow, pressed && isPDFAvailable && styles.pressed, { paddingVertical: 4 }]}
        onPress={onPress}
        disabled={!isPDFAvailable && !isLoading}
      >
        {isLoading || !isPDFAvailable ? (
          <AnimatedSpinner />
        ) : (
          <MoreIcons name={'download'} color={Theme.colors.darkBlue[900]} size={24} />
        )}
        <Spacer spacing={4} horizontal />
        <Text
          style={[
            styles.normalText,
            { color: isPDFAvailable ? Theme.colors.darkBlue[900] : Theme.colors.darkBlue[200] },
          ]}
        >
          {label}
        </Text>
      </Pressable>
      <Spacer spacing={4} />
    </>
  );
};

const Billing = ({ contentId, onClose }: { contentId: string; onClose: () => void }) => {
  const t = useT();
  const orderPayment = useOrdersStore()?.orderPayment;
  const setOrderPayment = useOrdersStore((state) => state.setOrderPayment);
  const hasTicketsReceiptPdf = orderPayment?.hasTicketsReceiptPdf;
  const hasServiceFeeReceiptPdf = orderPayment?.hasServiceFeeReceiptPdf;
  const hasDownloadablePdf = hasTicketsReceiptPdf || hasServiceFeeReceiptPdf;
  const [showPdfOptions, setShowPdfOptions] = useState(false);
  const [loadingReceipt, setLoadingReceipt] = useState<'ticket' | 'service_fee' | 'donation' | null>(null);

  const { mutate, isPending: isLoading } = useMutation({
    mutationFn: () => getOrderPayment(contentId),
    onSuccess: (data) => {
      setOrderPayment(mapOrderPayment(data));
    },
    onError: () => {
      onClose();
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    },
  });

  useEffect(() => {
    if (contentId && !orderPayment) {
      mutate();
    }
  }, [contentId, orderPayment, mutate]);

  // Show skeleton while loading
  if (isLoading || !orderPayment) {
    return (
      <View style={{ width: '100%' }}>
        <SkeletonContent
          isLoading={true}
          boneColor={Theme.colors.grey[300]}
          containerStyle={{ width: '100%' }}
          layout={[{ key: 'title', width: 124, height: 24, marginBottom: 16 }]}
        />
        <View style={styles.sectionContainer}>
          <SkeletonContent
            isLoading={true}
            boneColor={Theme.colors.grey[300]}
            containerStyle={styles.row}
            layout={[
              { key: 'section', width: 216, height: 16, marginBottom: 8 },
              { key: 'button', width: 57, height: 16 },
            ]}
          />
          <SkeletonContent
            isLoading={true}
            boneColor={Theme.colors.grey[300]}
            containerStyle={styles.row}
            layout={[
              { key: 'section', width: 216, height: 16, marginBottom: 8 },
              { key: 'button', width: 57, height: 16, marginBottom: 8 },
            ]}
          />
          <Divider />
          <SkeletonContent
            isLoading={true}
            boneColor={Theme.colors.grey[300]}
            containerStyle={styles.row}
            layout={[
              { key: 'section', width: 216, height: 16, marginTop: 16 },
              { key: 'button', width: 57, height: 16, marginTop: 16 },
            ]}
          />
        </View>
        <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
      </View>
    );
  }

  const handleDownloadReceipt = async (receiptType: 'ticket' | 'service_fee' | 'donation') => {
    setLoadingReceipt(receiptType);

    if (!orderPayment) {
      console.error('[Billing] No order payment details available');
      return;
    }

    let url: string | undefined;

    // Determine the URL/contentId based on receipt type
    // Can be absolute URL, relative path, or contentId
    switch (receiptType) {
      case 'ticket':
        url = getInvoicePdfUrl(orderPayment.ticketsReceiptUrl);
        break;
      case 'service_fee':
        url = orderPayment.serviceFeeReceiptUrl;
        break;
      case 'donation':
        url = orderPayment.donationFeeReceiptUrl;
        break;
    }

    if (!url) {
      console.error(`[Billing] No URL found for ${receiptType} receipt`);
      return;
    }

    try {
      // Download and share the receipt
      const wasShared = await downloadAndShareReceipt(url, receiptType);
      onClose();
      if (wasShared) {
        setLoadingReceipt(null);
        Toast.show({ ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS], text1: t('Receipt downloaded successfully') });
      }
    } catch (error) {
      console.error(`[Billing] Error downloading ${receiptType} receipt:`, error);
      onClose();
      setLoadingReceipt(null);
      Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
    }
  };
  return (
    <View>
      {!showPdfOptions ? (
        <>
          <Text style={styles.semiboldText}>{t('Billing')}</Text>
          <Spacer spacing={16} />
          <View style={styles.sectionContainer}>
            <View style={styles.row}>
              <Text style={styles.normalText}>{t('Tickets charge')}</Text>
              <Text style={styles.normalText}>{orderPayment?.ticketsAmount}</Text>
            </View>
            {orderPayment?.productsAmount ? (
              <>
                <Spacer spacing={8} />
                <View style={styles.row}>
                  <Text style={styles.normalText}>{t('Products charge')}</Text>
                  <Text style={styles.normalText}>{orderPayment?.productsAmount}</Text>
                </View>
              </>
            ) : null}
            {orderPayment?.serviceFee ? (
              <>
                <Spacer spacing={8} />
                <View style={styles.row}>
                  <Text style={styles.normalText}>{t('Service fee')}</Text>
                  <Text style={styles.normalText}>{orderPayment?.serviceFee}</Text>
                </View>
              </>
            ) : null}
            <Spacer spacing={16} />
            <Divider />
            <Spacer spacing={16} />
            <View style={styles.row}>
              <Text style={styles.semiboldText}>{t('Total')}</Text>
              <Text style={styles.normalText}>{orderPayment?.totalAmount}</Text>
            </View>
          </View>
          {hasDownloadablePdf ? (
            <>
              <Spacer spacing={8} />
              <Pressable style={styles.simpleRow} onPress={() => setShowPdfOptions(true)}>
                {({ pressed }) => (
                  <>
                    <MoreIcons
                      name={'download'}
                      color={pressed ? Theme.colors.purple[900] : Theme.colors.purple[500]}
                      size={24}
                    />
                    <Spacer spacing={4} horizontal />
                    <Text style={pressed ? styles.pressedText : styles.pressableText}>{t('Billing receipts')}</Text>
                  </>
                )}
              </Pressable>
            </>
          ) : null}
          <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
        </>
      ) : (
        <>
          <Text style={styles.semiboldText}>{t('Billing')}</Text>
          <Spacer spacing={16} />
          {orderPayment?.ticketsReceiptUrl ? (
            <DownloadPDF
              label={t('Ticket payment receipt')}
              onPress={() => handleDownloadReceipt('ticket')}
              isPDFAvailable={hasTicketsReceiptPdf}
              isLoading={loadingReceipt === 'ticket'}
            />
          ) : null}
          {orderPayment?.serviceFeeReceiptUrl ? (
            <DownloadPDF
              label={t('Service fee receipt')}
              onPress={() => handleDownloadReceipt('service_fee')}
              isPDFAvailable={hasServiceFeeReceiptPdf}
              isLoading={loadingReceipt === 'service_fee'}
            />
          ) : null}
          {orderPayment?.donationFeeReceiptUrl ? (
            <DownloadPDF
              label={t('Additional charge receipt')}
              onPress={() => handleDownloadReceipt('donation')}
              isLoading={loadingReceipt === 'donation'}
            />
          ) : null}
          <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  simpleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pressed: {
    backgroundColor: Theme.colors.purple[50],
    borderRadius: 8,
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

export default Billing;
