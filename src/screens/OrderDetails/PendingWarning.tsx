import dayjs from 'dayjs';
import { useT } from '@transifex/react';
import { Linking, Pressable, StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { Config } from 'react-native-config';
import { useNavigation } from '@react-navigation/native';

import { useOrdersStore, useUserStore } from '@store';
import { getPaymentUrl } from '@utils/orderDetailsHelpers';
import { downloadAndPrintCashPaymentPDF, downloadAndShareCashPaymentPDF } from '@utils/pdfHelpers';

import Spacer from '@components/Spacer';
import Divider from '@components/Divider';
import { MoreIcons } from '@components/icons';
import { PrimaryButton } from '@components/buttons';

import { Theme } from '@theme';

const PressableText = ({
  icon,
  label,
  onPress,
  isLoading,
}: {
  icon: string;
  label: string;
  onPress: () => void;
  isLoading?: boolean;
}) => {
  const t = useT();
  return (
    <Pressable style={styles.button} onPress={onPress} disabled={isLoading}>
      {({ pressed }) => (
        <>
          {isLoading ? (
            <ActivityIndicator size="small" color={Theme.colors.purple[500]} />
          ) : (
            <MoreIcons name={icon} color={pressed ? Theme.colors.purple[900] : Theme.colors.purple[500]} size={16} />
          )}
          <Spacer spacing={8} horizontal />
          <Text
            style={[
              styles.buttonText,
              {
                color: isLoading
                  ? Theme.colors.grey[600]
                  : pressed
                  ? Theme.colors.purple[900]
                  : Theme.colors.purple[500],
              },
            ]}
          >
            {t(label)}
          </Text>
        </>
      )}
    </Pressable>
  );
};

const PendingWarning = () => {
  const t = useT();
  const orderDetails = useOrdersStore()?.orderDetails;
  const amount = orderDetails?.outstandingAmount;
  const expirationDate = dayjs(orderDetails?.payUntil).format('DD MMM YYYY, HH:mm');
  const payWithCashCode = orderDetails?.payWithCashCode;
  const contentId = orderDetails?.id || '';
  const travelBaseUrl = orderDetails?.travelBaseUrl;
  const setCurrentUrl = useUserStore()?.setCurrentUrl;
  const [isPrinting, setIsPrinting] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const navigation = useNavigation();

  const handlePressOTRO = () => {
    // Handle press event for "viva spot"
    Linking.openURL(`${Config.BASE_URL_HOME}/el/physical-spots/`);
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    try {
      await downloadAndPrintCashPaymentPDF(contentId, travelBaseUrl);
    } finally {
      setIsPrinting(false);
    }
  };

  const handleShare = async () => {
    setIsSharing(true);
    try {
      await downloadAndShareCashPaymentPDF(contentId, travelBaseUrl);
    } finally {
      setIsSharing(false);
    }
  };

  const handlePayNow = () => {
    const ticketContentId = orderDetails?.requestKey?.toLowerCase() || '';
    const paymentUrl = getPaymentUrl(ticketContentId);
    setIsPaymentLoading(true);
    setCurrentUrl(paymentUrl);
    navigation.navigate('EventDetails');
  };

  return (
    <View style={styles.container}>
      <View style={styles.innerContainer}>
        <Text style={styles.semiboldText}>{t('Payment')}</Text>
        <Spacer spacing={8} />
        <View style={styles.outstandingContainer}>
          <Text style={styles.normalText}>{t(`Outstanding amount: ${amount}`)}</Text>
        </View>
        <Spacer spacing={8} />
        <View style={styles.warningContainer}>
          <MoreIcons name={'warning-sign'} color={Theme.colors.orange[500]} size={24} />
          <Spacer spacing={8} horizontal />
          <Text style={styles.normalText}>
            {t('Your reservation is valid until ')}
            <Text style={styles.semiboldText}>{expirationDate}</Text>
            {t(
              ', but it does not guarantee a seat. Seats are only confirmed upon ticket payment and are subject to availability. To secure your spot, we recommend completing your payment as soon as possible.',
            )}
          </Text>
        </View>
        <Spacer spacing={16} />
        <Text style={styles.semiboldText}>{t('Payment methods')}</Text>
        <Spacer spacing={8} />
        <View style={styles.payContainer}>
          <Text style={styles.semiboldText}>{t('Online payment')}</Text>
          <Spacer spacing={4} />
          <Text style={styles.normalText}>
            {t('Save time by paying online now and complete your order in just a few minutes.')}
          </Text>
          <Spacer spacing={8} />
          <PrimaryButton
            primaryLabel={t('Pay now')}
            onPress={handlePayNow}
            fitContent={true}
            containerStyle={{ alignSelf: 'flex-start' }}
            isDisabled={isPaymentLoading}
          />
          <Spacer spacing={8} />
          <Spacer spacing={6} />
          <Divider color={Theme.colors.grey[600]} />
          <Spacer spacing={6} />
          <Spacer spacing={8} />
          <Text style={styles.semiboldText}>{t('Pay with cash')}</Text>
          <Spacer spacing={4} />
          <Text style={styles.normalText}>{t('Payment code (not for a bank deposit):')}</Text>
          <Spacer spacing={2} />
          <Text style={styles.semiboldText}>{payWithCashCode}</Text>
          <Spacer spacing={4} />
          <Pressable onPress={handlePressOTRO}>
            <Text style={styles.normalText}>
              {t('You can always pay with cash at an available ')}
              <Text style={styles.purpleText}>{t('viva spot')}</Text>
              <Text>{t(' in your area.')}</Text>
            </Text>
          </Pressable>
          <Spacer spacing={4} />
          <Text style={styles.greyText}>
            {t('There is a transaction fee of 2€ for Public and 1€ for other viva spots.')}
          </Text>
          <Spacer spacing={4} />
          <View style={styles.row}>
            <PressableText label="Print" icon="images" onPress={handlePrint} isLoading={isPrinting} />
            <Spacer spacing={24} horizontal />
            <PressableText label="Share" icon="context" onPress={handleShare} isLoading={isSharing} />
          </View>
        </View>
      </View>
      <Spacer spacing={24} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  innerContainer: {
    flex: 1,
    backgroundColor: Theme.colors.white,
    padding: 12,
    borderRadius: 8,
  },
  outstandingContainer: {
    flex: 1,
    backgroundColor: Theme.colors.orange[50],
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.orange[500],
  },
  warningContainer: {
    flex: 1,
    backgroundColor: Theme.colors.orange[50],
    paddingVertical: 8,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: 8,
    flexDirection: 'row',
  },
  payContainer: {
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Theme.colors.grey[600],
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

export default PendingWarning;
