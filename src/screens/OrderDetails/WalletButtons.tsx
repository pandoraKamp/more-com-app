import React, { useState } from 'react';
import { View, TouchableOpacity, StyleSheet, Platform, ActivityIndicator, Alert, Text } from 'react-native';
import { addToAppleWallet, addToGooglePay } from '@utils/walletPasses';
import { Theme } from '@theme';
import FastImage from 'react-native-fast-image';
import { useT } from '@transifex/react';
import AnimatedSpinner from '@components/spinners/AnimatedSpinner';

interface WalletButtonsProps {
  contentId: string;
  ticketId: number;
  status: string;
}

const apple_wallet = require('../../../assets/images/apple_wallet.png');
const google_pay = require('../../../assets/images/google_wallet.png');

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
      await addToAppleWallet(t, contentId, ticketId);
      // Success - pass was added
    } finally {
      setIsLoading(false);
    }
  };

  const handleGooglePay = async () => {
    setIsLoading(true);
    try {
      await addToGooglePay(contentId, ticketId);
      // Success - Google Pay app opened
    } finally {
      setIsLoading(false);
    }
  };

  if (Platform.OS === 'ios') {
    return (
      <TouchableOpacity onPress={handleAppleWallet} disabled={isLoading} style={styles.container} activeOpacity={0.7}>
        <FastImage
          source={apple_wallet}
          style={{ width: 183, height: 32, opacity: isLoading ? 0.3 : 1 }}
          resizeMode={FastImage.resizeMode.contain}
        />
        {isLoading ? (
          <View style={styles.spinner}>
            <AnimatedSpinner isDisabled={false} />
          </View>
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
        <FastImage
          source={google_pay}
          style={{ width: 230, height: 32, opacity: isLoading ? 0.3 : 1 }}
          resizeMode={FastImage.resizeMode.contain}
        />
        {isLoading ? (
          <View style={styles.spinner}>
            <AnimatedSpinner isDisabled={false} />
          </View>
        ) : null}
      </TouchableOpacity>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    width: 183,
    height: 32,
    borderRadius: 8
  },
  googlePayButton: {
    alignSelf: 'center',
    width: 223,
    height: 32,
    borderRadius: 6.66,
  },
  spinner: {
    zIndex: 2,
    top: 0,
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonLabel: {
    color: Theme.colors.white,
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body2,
    textAlign: 'center',
  },
});

export default WalletButtons;
