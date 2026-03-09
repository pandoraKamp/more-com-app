import React, { forwardRef } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { useT } from '@transifex/react';

import { MoreIcons } from '@components/icons';

import { Theme } from '@theme';

export interface CashPaymentPDFViewProps {
  paymentCode: string | number;
  outstandingAmount: string;
  eventName: string;
  eventDateTime: string;
  location: string;
  expirationDate: string;
  totalTickets: number;
  totalProducts: number;
  barcodeUrl: string;
}

/**
 * A React Native View component that renders the cash payment receipt
 * This view is designed to be captured as an image and converted to PDF
 */
const CashPaymentPDFView = forwardRef<View, CashPaymentPDFViewProps>(
  (
    {
      paymentCode,
      outstandingAmount,
      eventName,
      eventDateTime,
      location,
      expirationDate,
      totalTickets,
      totalProducts,
      barcodeUrl,
    },
    ref,
  ) => {
    const t = useT();

    return (
      <View ref={ref} style={styles.container} collapsable={false}>
        {/* MORE Logo */}
        <View style={styles.logoContainer}>
          <Image source={require('../../../assets/images/more.png')} style={styles.logo} resizeMode="contain" />
        </View>

        {/* Title */}
        <Text style={styles.title}>{t('Cash Payment Details')}</Text>

        {/* Outstanding Amount Box */}
        <View style={styles.amountBox}>
          <Text style={styles.amountLabel}>{t('Outstanding Amount:')}</Text>
          <Text style={styles.amountValue}>{outstandingAmount}</Text>
        </View>

        {/* Payment Code Section */}
        <View style={styles.paymentCodeSection}>
          <Text style={styles.paymentCodeLabel}>{t('Payment code (not for a bank deposit):')}</Text>
          <Text style={styles.paymentCodeLabel}>{paymentCode}</Text>
        </View>

        {/* Event Info Box */}
        <View style={styles.eventBox}>
          <View style={styles.eventHeader}>
            <Text style={styles.eventName} numberOfLines={2}>
              {eventName}
            </Text>
            <View style={styles.countsContainer}>
              {totalTickets > 0 && (
                <View style={styles.countItem}>
                  <Text style={styles.countText}>{totalTickets}</Text>
                  <MoreIcons name="ticket" size={16} color={Theme.colors.purple[500]} />
                </View>
              )}
              {totalProducts > 0 && (
                <View style={styles.countItem}>
                  <Text style={styles.countText}>{totalProducts}</Text>
                  <MoreIcons name="shopping-bag" size={14} color={Theme.colors.purple[500]} />
                </View>
              )}
            </View>
          </View>
          <View style={styles.infoRow}>
            <MoreIcons name="calendar" size={18} color={Theme.colors.darkBlue[900]} />
            <Text style={styles.infoText}>{eventDateTime}</Text>
          </View>
          <View style={styles.infoRow}>
            <MoreIcons name="location-marker" size={18} color={Theme.colors.darkBlue[900]} />
            <Text style={styles.infoText}>{location}</Text>
          </View>
        </View>

        {/* Warning Box */}
        <View style={styles.warningBox}>
          <MoreIcons name="warning-sign" size={20} color={Theme.colors.orange[500]} />
          <Text style={styles.warningText}>
            {t('Your reservation is valid until')} <Text style={styles.warningBold}>{expirationDate}</Text>,{' '}
            {t(
              'but it does not guarantee a seat. Seats are only confirmed upon ticket payment and are subject to availability.',
            )}
          </Text>
        </View>

        {/* Barcode Section */}
        <View style={styles.barcodeSection}>
          <Text style={styles.barcodeNote}>{t('This is not an actual ticket')}</Text>
          <Image source={{ uri: barcodeUrl }} style={styles.barcodeImage} resizeMode="contain" />
          <Text style={styles.barcodeNumber}>{paymentCode}</Text>
        </View>
      </View>
    );
  },
);

CashPaymentPDFView.displayName = 'CashPaymentPDFView';

const styles = StyleSheet.create({
  container: {
    width: 595, // A4 width
    height: 842, // A4 height
    backgroundColor: Theme.colors.white,
    paddingVertical: 40,
    paddingHorizontal: 16,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    width: 100,
    height: 36,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: 18,
    color: Theme.colors.darkBlue[900],
    marginBottom: 20,
  },
  amountBox: {
    backgroundColor: Theme.colors.orange[50],
    borderWidth: 1,
    borderColor: Theme.colors.orange[500],
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  amountLabel: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  amountValue: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.darkBlue[900],
  },
  paymentCodeSection: {
    marginBottom: 12,
  },
  paymentCodeLabel: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    marginBottom: 4,
  },
  eventBox: {
    borderWidth: 1,
    borderColor: Theme.colors.grey[300],
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  eventName: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    flex: 1,
    marginRight: 12,
    marginBottom: 4,
  },
  countsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  countItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  countText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.purple[500],
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
  warningBox: {
    backgroundColor: Theme.colors.orange[50],
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
    marginBottom: 24,
  },
  warningText: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
    flex: 1,
    lineHeight: 18,
  },
  warningBold: {
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
  barcodeSection: {
    alignItems: 'center',
  },
  barcodeNote: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.caption,
    color: Theme.colors.darkBlue[900],
  },
  barcodeImage: {
    width: 250,
    height: 70,
  },
  barcodeNumber: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body2,
    color: Theme.colors.darkBlue[900],
  },
});

export default CashPaymentPDFView;
