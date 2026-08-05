import React, { useState } from 'react';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';

import useIsSamsungDevice from '../../hooks/useIsSamsungDevice';
import { addToAppleWallet, addToGooglePay, addToSamsungWallet } from '@utils/walletPasses';

import AnimatedSpinner from '@components/spinners/AnimatedSpinner';
import Spacer from '@components/Spacer';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';

interface WalletButtonsProps {
  contentId: string;
  ticketId: number;
  status: string;
  isGov?: boolean;
}

const apple_wallet = require('../../../assets/images/apple_wallet.png');
const google_pay = require('../../../assets/images/google_wallet.png');
const samsung_pay = require('../../../assets/images/samsung_button.png');

const WalletButtons: React.FC<WalletButtonsProps> = ({ contentId, ticketId, status, isGov = false }) => {
  const t = useT();
  const isSamsungDevice = useIsSamsungDevice();
  const [isLoading, setIsLoading] = useState(false);
  const [isSamsungLoading, setIsSamsungLoading] = useState(false);

  // Only show for completed tickets
  if (status !== ORDER_STATUS.COMPLETED && !isGov) {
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

  const handleSamsungPay = async () => {
    setIsSamsungLoading(true);
    try {
      await addToSamsungWallet(contentId, ticketId);
    } finally {
      setIsSamsungLoading(false);
    }
  };

  if (Platform.OS === 'ios') {
    return (
      <TouchableOpacity onPress={handleAppleWallet} disabled={isLoading} style={styles.container} activeOpacity={0.7}>
        <FastImage
          source={apple_wallet}
          style={{ width: 200, height: 40, opacity: isLoading ? 0.3 : 1 }}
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
      <>
        {isSamsungDevice ? (
          <>
            <TouchableOpacity
              onPress={handleSamsungPay}
              disabled={isLoading || isSamsungLoading}
              style={styles.samsungPayButton}
              activeOpacity={0.7}
            >
              <FastImage
                source={samsung_pay}
                style={{ width: 230, height: 37, opacity: isLoading ? 0.3 : 1 }}
                resizeMode={FastImage.resizeMode.contain}
              />
              {isSamsungLoading ? (
                <View style={styles.spinner}>
                  <AnimatedSpinner isDisabled={false} />
                </View>
              ) : null}
            </TouchableOpacity>
            <Spacer spacing={12} />
          </>
        ) : null}
        <TouchableOpacity
          onPress={handleGooglePay}
          disabled={isLoading || isSamsungLoading}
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
      </>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    width: 200,
    height: 40,
    borderRadius: 8,
  },
  googlePayButton: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 279,
    height: 40,
    borderRadius: 6.66,
  },
  samsungPayButton: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: 241,
    height: 40,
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
