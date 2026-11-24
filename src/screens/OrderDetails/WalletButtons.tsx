import React, { useState } from 'react';
import { useT } from '@transifex/react';
import FastImage from 'react-native-fast-image';
import { View, TouchableOpacity, StyleSheet, Platform, Linking } from 'react-native';

import useIsSamsungDevice from '../../hooks/useIsSamsungDevice';
import {
  addSharedPassToAppleWallet,
  addSharedPassToGooglePay,
  addToAppleWallet,
  addToGooglePay,
  addToSamsungWallet,
} from '@utils/walletPasses';
import { useSharedOrder } from './SharedOrderContext';

import AnimatedSpinner from '@components/spinners/AnimatedSpinner';

import { Theme } from '@theme';
import { ORDER_STATUS } from '../../constants/orderDetails';
import { GovTicketType } from '../../types/orderDetails';
interface WalletButtonsProps {
  contentId: string;
  ticketId: number;
  status: string;
  govStatus: typeof ORDER_STATUS;
  isGov?: boolean;
  govTicketType?: GovTicketType;
  govCode?: string;
}

const apple_wallet = require('../../../assets/images/apple_wallet.png');
const google_pay = require('../../../assets/images/google_wallet.png');
const samsung_pay = require('../../../assets/images/samsung_button.png');
const gov_wallet = require('../../../assets/images/gov_wallet.png');

const WalletButtons: React.FC<WalletButtonsProps> = ({
  contentId,
  ticketId,
  status,
  govStatus,
  isGov = false,
  govTicketType,
  govCode,
}) => {
  const t = useT();
  const shared = useSharedOrder();
  const isSamsungDevice = useIsSamsungDevice();
  const [isLoading, setIsLoading] = useState(false);
  const [isSamsungLoading, setIsSamsungLoading] = useState(false);
  const [isGovLoading, setIsGovLoading] = useState(false);
  const isPending = govStatus === ORDER_STATUS.PENDING;
  const hasAddToWallet = isGov && isPending && govTicketType;
  const skipAddToWallet = isGov && isPending && !govTicketType;

  // Only show for completed tickets
  if ((status !== ORDER_STATUS.COMPLETED && !isGov) || skipAddToWallet) {
    return null;
  }

  const handleAppleWallet = async () => {
    setIsLoading(true);
    try {
      await (shared
        ? addSharedPassToAppleWallet(t, shared.shareId, String(ticketId))
        : addToAppleWallet(t, contentId, ticketId));
      // Success - pass was added
    } finally {
      setIsLoading(false);
    }
  };

  const handleGooglePay = async () => {
    setIsLoading(true);
    try {
      await (shared
        ? addSharedPassToGooglePay(shared.shareId, String(ticketId))
        : addToGooglePay(contentId, ticketId));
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

  const addToGovWallet = async () => {
    // if (!govType || !govCode) return;
    setIsGovLoading(true);
    try {
      const url = `https://tickets.gov.gr/personalize?type=${govTicketType}&code=${encodeURIComponent(govCode ?? '')}`;
      await Linking.openURL(url);
    } catch (error) {
      console.error('Error opening Gov wallet:', error);
    } finally {
      setIsGovLoading(false);
    }
  };

  if (hasAddToWallet) {
    return (
      <TouchableOpacity
        onPress={addToGovWallet}
        disabled={isGovLoading}
        style={{ alignSelf: 'center' }}
        activeOpacity={0.7}
      >
        <FastImage
          source={gov_wallet}
          style={[styles.govWallet, { opacity: isGovLoading ? 0.3 : 1 }]}
          resizeMode={FastImage.resizeMode.contain}
        />
        {isGovLoading ? (
          <View style={styles.spinner}>
            <AnimatedSpinner isDisabled={false} />
          </View>
        ) : null}
      </TouchableOpacity>
    );
  }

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
        {isSamsungDevice && !shared ? (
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
  govWallet: {
    width: 129,
    height: 38,
    alignSelf: 'center',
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
