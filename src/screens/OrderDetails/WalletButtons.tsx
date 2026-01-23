import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, ActivityIndicator, Alert, Text } from 'react-native';
import { addToAppleWallet, addToGooglePay } from '@utils/walletPasses';
import { Theme } from '@theme';
import FastImage from 'react-native-fast-image';
import { useT } from '@transifex/react';
import Spacer from '@components/Spacer';

interface WalletButtonsProps {
  contentId: string;
  ticketId: number;
  status: string;
}

const apple_icon = require('../../../assets/images/apple-wallet.png');
const google_icon = require('../../../assets/images/Google-wallet.png');

const WalletButtons: React.FC<WalletButtonsProps> = ({ contentId, ticketId, status }) => {
  const [isLoading, setIsLoading] = useState(false);
  const t = useT();

  // Only show for completed tickets
  if (status !== 'CO') {
    return null;
  }

  const handleAppleWallet = async () => {
    setIsLoading(true);
    try {
      await addToAppleWallet(contentId, ticketId);
      // Success - pass was added
    } catch (error) {
      console.error('Apple Wallet error:', error);
      Alert.alert(
        'Unable to Add to Wallet',
        'There was a problem adding your ticket to Apple Wallet. Please try again later.',
        [{ text: 'OK' }],
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGooglePay = async () => {
    setIsLoading(true);
    try {
      await addToGooglePay(contentId, ticketId);
      // Success - Google Pay app opened
    } catch (error) {
      console.error('Google Pay error:', error);
      Alert.alert(
        'Unable to Add to Google Pay',
        'There was a problem adding your ticket to Google Pay. Please try again later.',
        [{ text: 'OK' }],
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (Platform.OS === 'ios') {
    return (
      <TouchableOpacity onPress={handleAppleWallet} disabled={isLoading} style={styles.container} activeOpacity={0.7}>
        <FastImage source={apple_icon} style={{ width: 25, height: 19 }} />
        <Spacer spacing={6} horizontal />
        <Text style={styles.buttonLabel}>{t('Add to Apple Wallet')}</Text>
        {isLoading ? (
          <>
            <Spacer spacing={6} horizontal />
            <ActivityIndicator size="small" color={Theme.colors.white} />
          </>
        ) : null}
      </TouchableOpacity>
    );
  }

  if (Platform.OS === 'android') {
    return (
      <TouchableOpacity
        onPress={handleGooglePay}
        disabled={isLoading}
        style={styles.googlePayButton}
        activeOpacity={0.7}
      >
        <FastImage source={google_icon} style={{ width: 25, height: 19 }} />
        <Spacer spacing={6} horizontal />
        <Text style={styles.buttonLabel}>{t('Add to Google Wallet')}</Text>
        {isLoading ? (
          <>
            <Spacer spacing={6} horizontal />
            <ActivityIndicator size="small" color={Theme.colors.white} />
          </>
        ) : null}
      </TouchableOpacity>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: Theme.colors.black,
    borderRadius: 8,
    paddingHorizontal: 13,
    paddingVertical: 6,
  },
  googlePayButton: {
    borderColor: Theme.colors.grey[500],
    backgroundColor: '#1F1F1F',
    borderWidth: 1,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    paddingHorizontal: 30,
    paddingVertical: 6,
  },
  buttonLabel: {
    color: Theme.colors.white,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    textAlign: 'center',
  },
});

export default WalletButtons;
