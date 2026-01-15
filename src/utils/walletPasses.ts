/**
 * Wallet Pass Utilities
 * Handles Apple Wallet and Google Pay pass downloads and installation
 */

import { Linking, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import Config from 'react-native-config';
import { useAuthStore } from '@store';

// Safe import of the native wallet manager
let RNWalletManager: any = null;
try {
  RNWalletManager = require('react-native-wallet-manager').default;
} catch (error) {
  console.warn('[Wallet] Native wallet manager not available:', error);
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

    console.log(`[Wallet] Downloading pass from: ${url}`);

    const downloadResult = await RNFS.downloadFile({
      fromUrl: url,
      toFile: tempFilePath,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }).promise;

    if (downloadResult.statusCode === 200) {
      console.log(`[Wallet] Pass downloaded successfully to: ${tempFilePath}`);

      // Add pass to Apple Wallet using the correct method
      await RNWalletManager.showAddPassControllerFromFile(tempFilePath);

      console.log('[Wallet] ✅ Pass added to Apple Wallet successfully');

      // Clean up temp file
      try {
        await RNFS.unlink(tempFilePath);
        console.log('[Wallet] Temp file cleaned up');
      } catch (cleanupError) {
        console.warn('[Wallet] Failed to clean up temp file:', cleanupError);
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

    console.log(`[Wallet] Downloading pass bundle from: ${url}`);

    const downloadResult = await RNFS.downloadFile({
      fromUrl: url,
      toFile: tempFilePath,
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }).promise;

    if (downloadResult.statusCode === 200) {
      console.log(`[Wallet] Pass bundle downloaded successfully`);

      await RNWalletManager.showAddPassControllerFromFile(tempFilePath);

      console.log('[Wallet] ✅ All passes added to Apple Wallet successfully');

      try {
        await RNFS.unlink(tempFilePath);
      } catch (cleanupError) {
        console.warn('[Wallet] Failed to clean up temp file:', cleanupError);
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
 * Uses native Google Wallet API with JWT tokens
 *
 * @param contentId - Order/reservation GUID
 * @param ticketId - Individual ticket ID
 */
export const addToGooglePay = async (contentId: string, ticketId: number): Promise<void> => {
  if (Platform.OS !== 'android') {
    console.warn('[Wallet] Google Pay is only available on Android');
    return;
  }

  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const url = `${Config.MINI_SITE_URL}/_api/ticket-management/GetGooglePayPass/${contentId}/${ticketId}`;

  try {
    if (!RNWalletManager) {
      console.error('[Wallet] Native wallet manager not available');
      throw new Error('Google Pay native module not available. Please rebuild the app.');
    }

    console.log(`[Wallet] Fetching Google Pay JWT from: ${url}`);

    // Fetch the JWT token from the backend
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch Google Pay JWT: ${response.status}`);
    }

    const jwt = await response.text();
    console.log(`[Wallet] Got JWT, adding to Google Wallet`);

    // Use native module to add pass to Google Wallet
    await RNWalletManager.addPassToGoogleWallet(jwt);

    console.log('[Wallet] ✅ Pass added to Google Pay successfully');
  } catch (error) {
    console.error('[Wallet] Failed to add to Google Pay:', error);
    throw error;
  }
};

/**
 * Add all tickets for an order to Google Pay
 * Uses backend endpoint that handles multiple tickets and returns JWT
 *
 * @param contentId - Order/reservation GUID
 */
export const addAllToGooglePay = async (contentId: string): Promise<void> => {
  if (Platform.OS !== 'android') {
    console.warn('[Wallet] Google Pay is only available on Android');
    return;
  }

  const accessToken = useAuthStore.getState().tokens?.accessToken;
  const url = `${Config.MINI_SITE_URL}/_api/ticket-management/GetGooglePayPass/${contentId}`;

  try {
    if (!RNWalletManager) {
      console.error('[Wallet] Native wallet manager not available');
      throw new Error('Google Pay native module not available. Please rebuild the app.');
    }

    console.log(`[Wallet] Fetching Google Pay bundle JWT from: ${url}`);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch Google Pay JWT: ${response.status}`);
    }

    const jwt = await response.text();
    console.log(`[Wallet] Got JWT, adding bundle to Google Wallet`);

    await RNWalletManager.addPassToGoogleWallet(jwt);

    console.log('[Wallet] ✅ All passes added to Google Pay successfully');
  } catch (error) {
    console.error('[Wallet] Failed to add bundle to Google Pay:', error);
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
 * Check if a specific pass already exists in Apple Wallet
 * @param passTypeIdentifier - Pass type ID
 * @param serialNumber - Pass serial number
 */
export const hasPassInWallet = async (
  passTypeIdentifier: string,
  serialNumber: string
): Promise<boolean> => {
  if (Platform.OS !== 'ios') {
    return false;
  }

  if (!RNWalletManager) {
    return false;
  }

  try {
    const hasPass = await RNWalletManager.hasPass(passTypeIdentifier, serialNumber);
    return hasPass;
  } catch (error) {
    console.error('[Wallet] Error checking if pass exists:', error);
    return false;
  }
};
