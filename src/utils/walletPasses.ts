/**
 * Wallet Pass Utilities
 * Handles Apple Wallet and Google Pay pass downloads and installation
 */

import { Linking, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';

import { useAuthStore } from '@store';

import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { OrderDetailsToastTypes } from '../constants/toast';

// Safe import of the native wallet manager
let RNWalletManager: any = null;
try {
  RNWalletManager = require('react-native-wallet-manager').default;
} catch (error) {
  console.warn('[Wallet] Native wallet manager not available:', error);
  Toast.show({ ...OrderDetailsToastTypes[TOAST_TYPES.INFO], text1: 'Wallet functionality is limited on this device.' });
}

/**
 * Add a single ticket to Apple Wallet
 * Uses native library for seamless in-app experience
 * Falls back to browser if library fails
 *
 * @param contentId - Order/reservation GUID
 * @param ticketId - Individual ticket ID
 */
export const addToAppleWallet = async (contentId: string, ticketId: number): Promise<void> => {
  if (Platform.OS !== 'ios') {
    console.warn('[Wallet] Apple Wallet is only available on iOS');
    return;
  }

  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const url = `${Config.MINI_SITE_URL}/_api/ticket-management/GetAppleWalletPass/${contentId}/${ticketId}`;

  try {
    // Check if native module is available
    if (!RNWalletManager) {
      console.warn('[Wallet] Native wallet manager not available, using fallback');
      await Linking.openURL(url);
      return;
    }

    // Check if device supports passes
    const canAddPass = await RNWalletManager.canAddPasses();

    if (!canAddPass) {
      console.warn('[Wallet] Apple Wallet not available on this device');
      // Fallback to opening in browser
      await Linking.openURL(url);
      return;
    }

    // Download .pkpass file to temp directory
    const tempFilePath = `${RNFS.TemporaryDirectoryPath}/ticket_${ticketId}.pkpass`;

    const downloadResult = await RNFS.downloadFile({
      fromUrl: url,
      toFile: tempFilePath,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }).promise;

    if (downloadResult.statusCode === 200) {
      if (await hasPassInWallet(ticketId)) {
        await RNFS.unlink(tempFilePath).catch(() => {});
        Toast.show({
          ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
          text1: 'Ticket is already in your Apple Wallet.',
        });
        return;
      }

      const wasAdded = await RNWalletManager.addPassFromUrl(`file://${tempFilePath}`);

      // Clean up temp file
      try {
        await RNFS.unlink(tempFilePath);
        console.log('[Wallet] Temp file cleaned up');
      } catch (cleanupError) {
        console.warn('[Wallet] Failed to clean up temp file:', cleanupError);
      }

      if (wasAdded) {
        Toast.show({
          ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
          text1: 'Ticket added to Apple Wallet successfully.',
        });
      }
    } else {
      throw new Error(`Download failed with status: ${downloadResult.statusCode}`);
    }
  } catch (error) {
    console.error('[Wallet] Failed to add to Apple Wallet:', error);

    // Fallback to simple linking (opens in Safari)
    try {
      console.log('[Wallet] Falling back to browser method');
      await Linking.openURL(url);
    } catch (linkingError) {
      console.error('[Wallet] Fallback also failed:', linkingError);
      throw linkingError;
    }
  }
};

/**
 * Add all tickets for an order to Apple Wallet as a bundle
 * Uses backend endpoint that generates a bundle of all passes
 *
 * @param contentId - Order/reservation GUID
 */
export const addAllToAppleWallet = async (contentId: string): Promise<void> => {
  if (Platform.OS !== 'ios') {
    console.warn('[Wallet] Apple Wallet is only available on iOS');
    return;
  }

  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const url = `${Config.MINI_SITE_URL}/_api/ticket-management/GenerateAppleWalletPassBundle/${contentId}`;

  try {
    if (!RNWalletManager) {
      console.warn('[Wallet] Native wallet manager not available, using fallback');
      await Linking.openURL(url);
      return;
    }

    const canAddPass = await RNWalletManager.canAddPasses();

    if (!canAddPass) {
      console.warn('[Wallet] Apple Wallet not available on this device');
      await Linking.openURL(url);
      return;
    }

    const tempFilePath = `${RNFS.TemporaryDirectoryPath}/tickets_bundle_${contentId}.pkpass`;

    const downloadResult = await RNFS.downloadFile({
      fromUrl: url,
      toFile: tempFilePath,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }).promise;

    if (downloadResult.statusCode === 200) {
      console.log(`[Wallet] Pass bundle downloaded successfully`);

      const wasAdded = await RNWalletManager.addPassFromUrl(`file://${tempFilePath}`);

      try {
        await RNFS.unlink(tempFilePath);
      } catch (cleanupError) {
        console.warn('[Wallet] Failed to clean up temp file:', cleanupError);
      }

      if (wasAdded) {
        Toast.show({
          ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
          text1: 'Tickets added to Apple Wallet successfully.',
        });
      }
    } else {
      throw new Error(`Download failed with status: ${downloadResult.statusCode}`);
    }
  } catch (error) {
    console.error('[Wallet] Failed to add bundle to Apple Wallet:', error);

    try {
      console.log('[Wallet] Falling back to browser method');
      await Linking.openURL(url);
    } catch (linkingError) {
      console.error('[Wallet] Fallback also failed:', linkingError);
      throw linkingError;
    }
  }
};

/**
 * Add a single ticket to Google Pay
 * Opens the backend URL which handles the Google Wallet redirect flow
 *
 * @param contentId - Order/reservation GUID
 * @param ticketId - Individual ticket ID
 */
export const addToGooglePay = async (contentId: string, ticketId: number): Promise<void> => {
  if (Platform.OS !== 'android') {
    console.warn('[Wallet] Google Pay is only available on Android');
    return;
  }

  const url = `${Config.MINI_SITE_URL}/_api/ticket-management/GetGooglePayPass/${contentId}/${ticketId}`;
  const canAddPass = await RNWalletManager.canAddPasses();

  if (!canAddPass) {
    console.warn('[Wallet] Google Pay not available on this device');
    await Linking.openURL(url);
    return;
  }

  try {
    // Google Pay works by opening a URL that redirects to Google's service
    await RNWalletManager.addPassFromUrl(url);
  } catch (error) {
    await Linking.openURL(url);
    console.error('[Wallet] Failed to open Google Pay:', error);
    throw error;
  }
};

/**
 * Check if the device can add passes to Apple Wallet
 * Only works on iOS devices
 */
export const canAddPasses = async (): Promise<boolean> => {
  if (Platform.OS !== 'ios') {
    return false;
  }

  if (!RNWalletManager) {
    return false;
  }

  try {
    const canAdd = await RNWalletManager.canAddPasses();
    return canAdd;
  } catch (error) {
    console.error('[Wallet] Error checking pass support:', error);
    return false;
  }
};

/**
 * Check if a specific ticket pass already exists in Apple Wallet
 * @param ticketId - Individual ticket ID (used as serial number)
 */
export const hasPassInWallet = async (ticketId: number): Promise<boolean> => {
  if (Platform.OS !== 'ios') {
    return false;
  }

  if (!RNWalletManager) {
    return false;
  }

  try {
    const hasPass = await RNWalletManager.hasPass('pass.com.more.moreapp', String(ticketId));
    return hasPass;
  } catch (error) {
    console.error('[Wallet] Error checking if pass exists:', error);
    return false;
  }
};
