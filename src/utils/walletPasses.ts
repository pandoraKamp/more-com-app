/**
 * Wallet Pass Utilities
 * Handles Apple Wallet and Google Pay pass downloads and installation
 */

import { Linking, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';

import { useAuthStore } from '@store';
import { forceShareTokenRefresh, getShareFileRequest, getSharedGoogleWalletUrl } from '../api/ticketShares';

import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { OrderDetailsToastTypes } from '../constants/toast';

// Safe import of the native wallet manager
let RNWalletManager: any = null;
try {
  RNWalletManager = require('react-native-wallet-manager').default;
} catch (error) {
  console.warn('[Wallet] Native wallet manager not available:', error);
  Toast.show({
    ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
    text1: 'Wallet functionality is limited on this device.',
  });
}

/**
 * Add a single ticket to Apple Wallet
 * Uses native library for seamless in-app experience
 * Falls back to browser if library fails
 *
 * @param contentId - Order/reservation GUID
 * @param ticketId - Individual ticket ID
 */
export const addToAppleWallet = async (t: any, contentId: string, ticketId: number): Promise<void> => {
  if (Platform.OS !== 'ios') {
    console.warn('[Wallet] Apple Wallet is only available on iOS');
    return;
  }

  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const url = `${Config.MINI_SITE_URL}/_api/ticket-management/GetAppleWalletPass/${contentId}/${ticketId}`;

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

  const statusCode = await downloadAndInstallPass(t, ticketId, url, { Authorization: `Bearer ${accessToken}` });
  if (statusCode !== 200) {
    throw new Error(`Download failed with status: ${statusCode}`);
  }
};

/**
 * Download a .pkpass file to the temp directory and, when the download succeeded, add it to Apple Wallet.
 * Returns the HTTP status code of the download; the caller decides what a non-200 means.
 */
const downloadAndInstallPass = async (
  t: any,
  ticketId: number | string,
  url: string,
  headers: Record<string, string>,
): Promise<number> => {
  const tempFilePath = `${RNFS.TemporaryDirectoryPath}/ticket_${ticketId}.pkpass`;

  const downloadResult = await RNFS.downloadFile({ fromUrl: url, toFile: tempFilePath, headers }).promise;

  if (downloadResult.statusCode !== 200) {
    await RNFS.unlink(tempFilePath).catch(() => {});
    return downloadResult.statusCode;
  }

  if (await hasPassInWallet(Number(ticketId))) {
    await RNFS.unlink(tempFilePath).catch(() => {});
    Toast.show({
      ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
      text1: t('Tickets are already in your Wallet.'),
    });
    return downloadResult.statusCode;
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
      text1: t('Ticket successfully added to Wallet.'),
    });
  }
  return downloadResult.statusCode;
};

const showWalletErrorToast = () => Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);

/**
 * Add one ticket of a shared order to Apple Wallet. The bearer-only URL cannot open in a browser, so there is no
 * Linking fallback: every failure shows the error toast. A 403 refreshes the share token and retries once.
 */
export const addSharedPassToAppleWallet = async (t: any, shareId: string, ticketId: string): Promise<void> => {
  if (Platform.OS !== 'ios') {
    return;
  }

  try {
    if (!RNWalletManager || !(await RNWalletManager.canAddPasses())) {
      throw new Error('Apple Wallet is not available on this device');
    }
    const request = await getShareFileRequest(shareId, 'apple', [ticketId]);
    let statusCode = await downloadAndInstallPass(t, ticketId, request.url, request.headers);
    if (statusCode === 403) {
      await forceShareTokenRefresh();
      // The first headers hold the old token
      const retry = await getShareFileRequest(shareId, 'apple', [ticketId]);
      statusCode = await downloadAndInstallPass(t, ticketId, retry.url, retry.headers);
    }
    if (statusCode !== 200) {
      throw new Error(`Download failed with status: ${statusCode}`);
    }
  } catch (error) {
    console.error('[Wallet] Failed to add shared pass to Apple Wallet:', error);
    showWalletErrorToast();
  }
};

/**
 * Add one ticket of a shared order to Google Pay. The url is a public pay.google.com link. Every failure (a 403 32001
 * after the owner cancels, a network error) shows the error toast.
 */
export const addSharedPassToGooglePay = async (shareId: string, ticketId: string): Promise<void> => {
  if (Platform.OS !== 'android') {
    return;
  }

  try {
    const url = await getSharedGoogleWalletUrl(shareId, ticketId);
    if (!RNWalletManager || !(await RNWalletManager.canAddPasses())) {
      await Linking.openURL(url);
      return;
    }
    try {
      await RNWalletManager.addPassFromUrl(url);
    } catch (error) {
      console.error('[Wallet] Failed to open Google Pay:', error);
      await Linking.openURL(url);
    }
  } catch (error) {
    console.error('[Wallet] Failed to add shared pass to Google Pay:', error);
    showWalletErrorToast();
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
 * Add a single ticket to Samsung Wallet
 * Opens the backend URL which generates a signed JWT and redirects to Samsung Wallet
 *
 * @param contentId - Order/reservation GUID
 * @param ticketId - Individual ticket ID
 */
export const addToSamsungWallet = async (contentId: string, ticketId: number): Promise<void> => {
  if (Platform.OS !== 'android') {
    console.warn('[Wallet] Samsung Wallet is only available on Android');
    return;
  }

  const url = `${Config.MINI_SITE_URL}/_api/ticket-management/GetSamsungWalletPass/${contentId}/${ticketId}`;

  try {
    await Linking.openURL(url);
  } catch (error) {
    console.error('[Wallet] Failed to open Samsung Wallet:', error);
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
