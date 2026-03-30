import { Platform, Alert } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import Config from 'react-native-config';
import { createPdf } from 'react-native-pdf-from-image';

import { useAuthStore } from '@store';

/**
 * Generates the barcode URL for the payment code
 */
export const getBarcodeUrl = (paymentCode: string | number, travelBaseUrl?: string): string => {
  const baseUrl = travelBaseUrl || Config.BASE_URL_HOME_API;
  return `${baseUrl}/cmstemplates/vivatravelaspx/data/common/barcode.ashx?linewidth=7&fontsize=30&height=140&hidetext=true&code=${paymentCode}`;
};

/**
 * Converts a captured image URI to PDF and shares it
 * Uses react-native-pdf-from-image for new architecture support
 * Returns true if the user completed the share action, false if dismissed
 */
export const convertImageToPDFAndShare = async (imageUri: string, filename: string): Promise<boolean> => {
  try {
    console.log('[PDF] Converting image to PDF:', imageUri);
    console.log('[PDF] Platform:', Platform.OS);

    // Normalize the image path based on platform
    // On Android, react-native-pdf-from-image expects file:// URIs
    // On iOS, it works with both formats
    let normalizedImagePath = imageUri;

    if (Platform.OS === 'android') {
      // Ensure the path has file:// prefix for Android
      if (!imageUri.startsWith('file://')) {
        normalizedImagePath = `file://${imageUri}`;
      }
    } else {
      // iOS - remove file:// if present, library works better with plain paths
      if (imageUri.startsWith('file://')) {
        normalizedImagePath = imageUri.replace('file://', '');
      }
    }

    console.log('[PDF] Normalized image path:', normalizedImagePath);

    // Create PDF from the captured image
    const { filePath } = await createPdf({
      imagePaths: [normalizedImagePath],
      name: filename,
    });

    console.log('[PDF] PDF created at:', filePath);

    // Share the PDF using the common sharePDF function
    const wasShared = await sharePDF(filePath, 'Cash Payment Receipt');
    console.log('[PDF] Share result:', wasShared);

    // Cleanup after delay
    const cleanupPath = imageUri.startsWith('file://') ? imageUri.replace('file://', '') : imageUri;
    setTimeout(async () => {
      try {
        await ReactNativeBlobUtil.fs.unlink(filePath.replace('file://', ''));
        await ReactNativeBlobUtil.fs.unlink(cleanupPath);
        console.log('[PDF] Cleaned up temporary files');
      } catch (e) {
        // Ignore cleanup errors
      }
    }, 10000);

    return wasShared;
  } catch (error: any) {
    console.error('[PDF] Error in convertImageToPDFAndShare:', error);
    Alert.alert('Error', 'Failed to generate the payment receipt. Please try again.');
    throw error;
  }
};

/**
 * Downloads a PDF using native fetch API (avoids HTTP/2 issues on Android)
 */
const downloadWithFetch = async (url: string, filePath: string, headers: Record<string, string>): Promise<string> => {
  console.log('[PDF Download] Using fetch API for download');

  const response = await fetch(url, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw new Error(`Failed to download PDF. Status code: ${response.status}`);
  }

  const contentType = response.headers.get('Content-Type') || response.headers.get('content-type');

  if (contentType && !contentType.includes('application/pdf')) {
    throw new Error(
      `Server returned ${contentType} instead of PDF. The endpoint may require different authentication.`,
    );
  }

  // Get the response as blob and convert to base64
  const blob = await response.blob();
  const reader = new FileReader();

  const base64Data = await new Promise<string>((resolve, reject) => {
    reader.onloadend = () => {
      const base64 = reader.result as string;
      // Remove the data URL prefix (e.g., "data:application/pdf;base64,")
      const base64Content = base64.split(',')[1];
      resolve(base64Content);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });

  // Write the base64 content to file
  await ReactNativeBlobUtil.fs.writeFile(filePath, base64Data, 'base64');

  // Verify file size
  const stat = await ReactNativeBlobUtil.fs.stat(filePath);
  if (stat.size < 100) {
    await ReactNativeBlobUtil.fs.unlink(filePath);
    throw new Error('Downloaded file is too small, may be corrupted');
  }

  return filePath;
};

/**
 * Downloads a PDF using ReactNativeBlobUtil (default method)
 */
const downloadWithBlobUtil = async (
  url: string,
  filePath: string,
  headers: Record<string, string>,
): Promise<string> => {
  console.log('[PDF Download] Using ReactNativeBlobUtil for download');

  const response = await ReactNativeBlobUtil.config({
    path: filePath,
    fileCache: true,
    timeout: 30000,
  }).fetch('GET', url, headers);

  const statusCode = response.info().status;
  const contentType = response.info().headers['Content-Type'] || response.info().headers['content-type'];

  if (statusCode === 200) {
    if (contentType && !contentType.includes('application/pdf')) {
      await ReactNativeBlobUtil.fs.unlink(filePath);
      throw new Error(
        `Server returned ${contentType} instead of PDF. The endpoint may require different authentication.`,
      );
    }

    const stat = await ReactNativeBlobUtil.fs.stat(filePath);
    if (stat.size < 100) {
      await ReactNativeBlobUtil.fs.unlink(filePath);
      throw new Error('Downloaded file is too small, may be corrupted');
    }

    return filePath;
  } else {
    throw new Error(`Failed to download PDF. Status code: ${statusCode}`);
  }
};

/**
 * Downloads a PDF from a URL and returns the local file path
 * Includes authentication headers for authenticated endpoints
 * Implements retry logic for HTTP/2 stream errors
 * On Android, falls back to fetch API if ReactNativeBlobUtil fails with HTTP/2 errors
 */
export const downloadPDF = async (url: string, filename: string, maxRetries: number = 3): Promise<string> => {
  const { dirs } = ReactNativeBlobUtil.fs;
  // Use CacheDir on Android for better compatibility with FileProvider and sharing
  const downloadDir = Platform.OS === 'ios' ? dirs.DocumentDir : dirs.CacheDir;
  const filePath = `${downloadDir}/${filename}.pdf`;

  console.log('[PDF Download] Starting download from:', url);
  console.log('[PDF Download] Saving to:', filePath);

  // Get authentication from store
  const authCookie = useAuthStore.getState().authCookie;

  // Build headers with authentication
  const headers: Record<string, string> = {
    Accept: 'application/pdf,*/*',
    'Cache-Control': 'no-cache',
    'User-Agent':
      'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  };

  if (authCookie) {
    headers['Cookie'] = authCookie;
    console.log('[PDF Download] Using auth cookie:', authCookie.substring(0, 50) + '...');
  } else {
    console.warn('[PDF Download] No auth cookie found - request may fail');
  }

  console.log('[PDF Download] Using auth headers:', Object.keys(headers));

  let lastError: Error | null = null;
  let useFetchFallback = false;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`[PDF Download] Attempt ${attempt}/${maxRetries}${useFetchFallback ? ' (using fetch)' : ''}`);

      // Clean up any existing file from previous attempt
      const fileExists = await ReactNativeBlobUtil.fs.exists(filePath);
      if (fileExists) {
        await ReactNativeBlobUtil.fs.unlink(filePath);
      }

      // On Android, use fetch API fallback after HTTP/2 errors
      if (Platform.OS === 'android' && useFetchFallback) {
        const result = await downloadWithFetch(url, filePath, headers);
        console.log('[PDF Download] Download successful (via fetch)');
        return result;
      } else {
        const result = await downloadWithBlobUtil(url, filePath, headers);
        console.log('[PDF Download] Download successful');
        return result;
      }
    } catch (error: any) {
      lastError = error;
      console.error(`[PDF Download] Attempt ${attempt} failed:`, error?.message || error);

      // Check if this is an HTTP/2 stream error (Android specific)
      const isHttp2Error = error?.message?.includes('stream was reset') || error?.message?.includes('INTERNAL_ERROR');

      // Check if this is a general retryable error
      const isRetryable =
        isHttp2Error ||
        error?.message?.includes('network') ||
        error?.message?.includes('timeout') ||
        error?.message?.includes('connection');

      if (isRetryable && attempt < maxRetries) {
        // On Android, switch to fetch API fallback after HTTP/2 errors
        if (Platform.OS === 'android' && isHttp2Error && !useFetchFallback) {
          console.log('[PDF Download] Switching to fetch API fallback due to HTTP/2 error');
          useFetchFallback = true;
        }

        // Wait before retrying (exponential backoff: 1s, 2s, 4s)
        const delay = Math.pow(2, attempt - 1) * 1000;
        console.log(`[PDF Download] Retrying in ${delay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else if (!isRetryable) {
        // Non-retryable error, throw immediately
        throw error;
      }
    }
  }

  // All retries exhausted
  throw lastError || new Error('Failed to download PDF after multiple attempts');
};

/**
 * Shares a PDF file using the native share dialog
 * Returns true if the user completed the share action, false if dismissed
 */
export const sharePDF = async (filePath: string, title: string = 'Cash Payment Receipt'): Promise<boolean> => {
  try {
    // For file existence check, we need path without file:// prefix
    const pathForCheck = filePath.startsWith('file://') ? filePath.replace('file://', '') : filePath;

    // For sharing, Android requires file:// prefix, iOS works with both
    const shareUrl =
      Platform.OS === 'android' ? (filePath.startsWith('file://') ? filePath : `file://${filePath}`) : pathForCheck;

    // Verify file exists before sharing
    const fileExists = await ReactNativeBlobUtil.fs.exists(pathForCheck);

    if (!fileExists) {
      throw new Error(`PDF file not found at: ${pathForCheck}`);
    }

    // Platform-specific share options
    const shareOptions =
      Platform.OS === 'android'
        ? {
            title: title,
            url: shareUrl,
            type: 'application/pdf',
            failOnCancel: false,
            showAppsToView: true,
            saveToFiles: true,
          }
        : {
            title: title,
            url: shareUrl,
            type: 'application/pdf',
            failOnCancel: false,
          };

    const result = await Share.open(shareOptions);

    // Check if user dismissed the share dialog without sharing
    if (result.dismissedAction) {
      return false;
    }

    return true;
  } catch (error: any) {
    if (error.message !== 'User did not share') {
      throw error;
    }
    // User dismissed the share dialog without sharing
    return false;
  }
};

/**
 * Saves a PDF file directly to the public Downloads folder (Android)
 * Uses MediaStore API for Android 10+ compatibility
 * Returns true if saved successfully
 */
export const savePDFToDownloads = async (filePath: string, filename: string): Promise<boolean> => {
  try {
    const pathForCheck = filePath.startsWith('file://') ? filePath.replace('file://', '') : filePath;

    // Verify file exists
    const fileExists = await ReactNativeBlobUtil.fs.exists(pathForCheck);
    if (!fileExists) {
      throw new Error(`PDF file not found at: ${pathForCheck}`);
    }

    // Use MediaCollection.copyToMediaStore for Android 10+ (Scoped Storage)
    // This saves directly to the public Downloads folder
    const result = await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
      {
        name: `${filename}.pdf`,
        parentFolder: '',
        mimeType: 'application/pdf',
      },
      'Download',
      pathForCheck,
    );

    return true;
  } catch (error: any) {
    console.error('[PDF Save] Error saving to downloads:', error);
    throw error;
  }
};

/**
 * Opens a PDF file for printing
 * On iOS: Opens the print dialog
 * On Android: Opens the PDF in an external viewer
 */
export const printPDF = async (filePath: string): Promise<void> => {
  try {
    if (Platform.OS === 'ios') {
      // On iOS, use Share API which includes print option
      const shareOptions = {
        title: 'Print',
        url: filePath,
        type: 'application/pdf',
        failOnCancel: false,
      };
      await Share.open(shareOptions);
    } else {
      // On Android, open the PDF with default PDF viewer
      await ReactNativeBlobUtil.android.actionViewIntent(filePath, 'application/pdf');
    }
  } catch (error: any) {
    throw error;
  }
};

/**
 * Generates the receipt PDF URL based on the ASPX endpoint
 * Used for tickets receipt, service fee receipt, and donation receipt
 */
export const getReceiptPdfUrl = (contentId: string, travelBaseUrl?: string): string => {
  const baseUrl = travelBaseUrl || Config.BASE_URL_HOME_API;
  return `${baseUrl}/cmstemplates/vivatravelaspx/data/common/invoiceDownload.ashx?g=${contentId}`;
};

/**
 * Generates the MyData invoice PDF URL
 * Used for payment receipts from MyData invoicing system
 */
export const getInvoicePdfUrl = (url: string, baseUrl?: string): string => {
  const apiBase = baseUrl || Config.BASE_URL_HOME_API;
  // Remove trailing slash from base URL and leading slash from url to avoid double slashes
  const cleanBase = apiBase.endsWith('/') ? apiBase.slice(0, -1) : apiBase;
  const cleanUrl = url.startsWith('/') ? url.slice(1) : url;
  return `${cleanBase}/${cleanUrl}`;
};

/**
 * Downloads and shares a receipt PDF
 * Generic function for sharing all receipt types
 * Returns true if the user completed the share action, false if dismissed
 */
export const downloadAndShareReceipt = async (
  url: string,
  receiptType: 'ticket' | 'service_fee' | 'donation' | 'payment',
): Promise<boolean> => {
  try {
    const filename = `${receiptType}_receipt_${Date.now()}`;

    // Download the PDF
    const filePath = await downloadPDF(url, filename);

    // Share the PDF
    const title = `${receiptType.replace('_', ' ')} Receipt`;
    return await sharePDF(filePath, title);
  } catch (error) {
    console.error(`[Receipt] Error sharing ${receiptType} receipt:`, error);
    return false;
  }
};

export const getTicketPdfUrl = (orderId: string, travelBaseUrl: string, ticketId?: string): string => {
  if (ticketId) {
    return `${travelBaseUrl}/CMSTemplates/VivaTravelASPX/data/common/theater-ticket.ashx?g=${orderId}&t=${ticketId}`;
  }
  return `${travelBaseUrl}/CMSTemplates/VivaTravelASPX/data/common/theater-ticket.ashx?g=${orderId}`;
};

export const getProductPdfUrl = (orderId: string, tellerBaseUrl: string, productId?: string): string => {
  if (productId) {
    return `${tellerBaseUrl}/data/pub/products.ashx?orderId=${orderId}&productId=${productId}`;
  }
  return `${tellerBaseUrl}/data/pub/products.ashx?orderId=${orderId}`;
};

const downloadShareAndCleanup = async (url: string, filename: string): Promise<boolean> => {
  const filePath = await downloadPDF(url, filename);
  return await sharePDF(filePath, filename);
};

export const downloadAndShareTickets = async (
  contentId: string,
  travelBaseUrl: string,
  selectedTicketIds: string,
  shareAll: boolean,
): Promise<boolean> => {
  try {
    if (shareAll) {
      const url = getTicketPdfUrl(contentId, travelBaseUrl);
      return await downloadShareAndCleanup(url, `tickets_${contentId}`);
    } else {
      const url = getTicketPdfUrl(contentId, travelBaseUrl, selectedTicketIds);
      return await downloadShareAndCleanup(url, `ticket_${contentId}_${selectedTicketIds}`);
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Downloads tickets PDF and saves directly to Downloads folder (Android only)
 * Returns true if saved successfully
 */
export const downloadAndSaveTickets = async (
  contentId: string,
  travelBaseUrl: string,
  selectedTicketIds: string,
  saveAll: boolean,
): Promise<boolean> => {
  try {
    const filename = saveAll ? `tickets_${contentId}` : `ticket_${contentId}_${selectedTicketIds}`;
    const url = saveAll
      ? getTicketPdfUrl(contentId, travelBaseUrl)
      : getTicketPdfUrl(contentId, travelBaseUrl, selectedTicketIds);

    const filePath = await downloadPDF(url, filename);
    return await savePDFToDownloads(filePath, filename);
  } catch (error) {
    throw error;
  }
};

export const downloadAndShareProducts = async (
  orderId: string,
  tellerBaseUrl: string,
  selectedProductIds: string,
  shareAll: boolean,
): Promise<boolean> => {
  try {
    if (shareAll) {
      const url = getProductPdfUrl(orderId, tellerBaseUrl);
      return await downloadShareAndCleanup(url, `products_${orderId}`);
    } else {
      const url = getProductPdfUrl(orderId, tellerBaseUrl, selectedProductIds);
      return await downloadShareAndCleanup(url, `product_${orderId}_${selectedProductIds}`);
    }
  } catch (error) {
    throw error;
  }
};

export const downloadAndSaveProducts = async (
  orderId: string,
  tellerBaseUrl: string,
  selectedProductIds: string,
  saveAll: boolean,
): Promise<boolean> => {
  try {
    const filename = saveAll ? `products_${orderId}` : `product_${orderId}_${selectedProductIds}`;
    if (saveAll) {
      const url = getProductPdfUrl(orderId, tellerBaseUrl);
      const filePath = await downloadPDF(url, filename);

      return await savePDFToDownloads(filePath, `products_${orderId}`);
    } else {
      const url = getProductPdfUrl(orderId, tellerBaseUrl, selectedProductIds);
      const filePath = await downloadPDF(url, filename);
      return await savePDFToDownloads(filePath, `product_${orderId}_${selectedProductIds}`);
    }
  } catch (error) {
    throw error;
  }
};
