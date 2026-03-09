import { Platform, Alert } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import Config from 'react-native-config';
import { createPdf } from 'react-native-pdf-from-image';

import { useAuthStore } from '@store';

/**
 * Data needed to generate the cash payment receipt PDF
 */
export interface CashPaymentPDFData {
  paymentCode: string | number;
  outstandingAmount: string;
  eventName: string;
  eventDateTime: string;
  location: string;
  expirationDate: string;
  totalTickets: number;
  totalProducts: number;
  travelBaseUrl?: string;
  culture?: string;
}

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
 */
export const convertImageToPDFAndShare = async (imageUri: string, filename: string): Promise<void> => {
  try {
    console.log('[PDF] Converting image to PDF:', imageUri);

    // Create PDF from the captured image
    const { filePath } = await createPdf({
      imagePaths: [imageUri],
      name: filename,
    });

    console.log('[PDF] PDF created at:', filePath);

    // Share the PDF
    const shareOptions = {
      title: 'Cash Payment Receipt',
      url: Platform.OS === 'ios' ? filePath : `file://${filePath}`,
      type: 'application/pdf',
      failOnCancel: false,
    };

    await Share.open(shareOptions);
    console.log('[PDF] Shared successfully');

    // Cleanup after delay
    setTimeout(async () => {
      try {
        await ReactNativeBlobUtil.fs.unlink(filePath);
        console.log('[PDF] Cleaned up temporary file');
      } catch (e) {
        // Ignore cleanup errors
      }
    }, 10000);
  } catch (error: any) {
    console.error('[PDF] Error in convertImageToPDFAndShare:', error);
    Alert.alert('Error', 'Failed to generate the payment receipt. Please try again.');
    throw error;
  }
};

/**
 * Downloads a PDF from a URL and returns the local file path
 * Includes authentication headers for authenticated endpoints
 */
export const downloadPDF = async (url: string, filename: string): Promise<string> => {
  try {
    const { dirs } = ReactNativeBlobUtil.fs;
    const downloadDir = Platform.OS === 'ios' ? dirs.DocumentDir : dirs.DownloadDir;
    const filePath = `${downloadDir}/${filename}.pdf`;

    console.log('[PDF Download] Starting download from:', url);
    console.log('[PDF Download] Saving to:', filePath);

    // Get authentication from store
    const authCookie = useAuthStore.getState().authCookie;

    // Build headers with authentication
    // ASP.NET .ashx handlers use session cookies, not Bearer tokens
    const headers: Record<string, string> = {};

    if (authCookie) {
      headers['Cookie'] = authCookie;
      console.log('[PDF Download] Using auth cookie:', authCookie.substring(0, 50) + '...');
    } else {
      console.warn('[PDF Download] No auth cookie found - request may fail');
    }

    console.log('[PDF Download] Using auth headers:', Object.keys(headers));

    const response = await ReactNativeBlobUtil.config({
      path: filePath,
      fileCache: true,
    }).fetch('GET', url, headers);

    const statusCode = response.info().status;
    const contentType = response.info().headers['Content-Type'] || response.info().headers['content-type'];

    if (statusCode === 200) {
      // Validate that we actually got a PDF
      if (contentType && !contentType.includes('application/pdf')) {
        // Not a PDF - might be HTML error page

        // Read first 500 characters to see what we got
        const content = await ReactNativeBlobUtil.fs.readFile(filePath, 'utf8');
        const preview = content.substring(0, 500);

        // Clean up the bad file
        await ReactNativeBlobUtil.fs.unlink(filePath);

        throw new Error(
          `Server returned ${contentType} instead of PDF. The endpoint may require different authentication.`,
        );
      }

      // Check file size
      const stat = await ReactNativeBlobUtil.fs.stat(filePath);

      if (stat.size < 100) {
        const content = await ReactNativeBlobUtil.fs.readFile(filePath, 'utf8');
        await ReactNativeBlobUtil.fs.unlink(filePath);
      }

      return filePath;
    } else {
      throw new Error(`Failed to download PDF. Status code: ${statusCode}`);
    }
  } catch (error) {
    throw error;
  }
};

/**
 * Shares a PDF file using the native share dialog
 */
export const sharePDF = async (filePath: string, title: string = 'Cash Payment Receipt'): Promise<void> => {
  try {
    const shareOptions = {
      title: title,
      url: Platform.OS === 'ios' ? filePath : `file://${filePath}`,
      type: 'application/pdf',
      failOnCancel: false,
    };

    console.log('[PDF Share] Sharing PDF:', shareOptions);
    await Share.open(shareOptions);
  } catch (error: any) {
    if (error.message !== 'User did not share') {
      console.error('[PDF Share] Error sharing PDF:', error);
      throw error;
    }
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
 * Downloads and shares the cash payment receipt PDF
 */
export const downloadAndShareCashPaymentPDF = async (contentId: string, travelBaseUrl?: string): Promise<void> => {
  try {
    const url = getCashPaymentPdfUrl(contentId, travelBaseUrl);
    const filename = `cash_payment_receipt_${contentId}`;

    // Download the PDF
    const filePath = await downloadPDF(url, filename);

    // Share the PDF
    await sharePDF(filePath, 'Cash Payment Receipt');

    // Clean up the file after sharing
    setTimeout(async () => {
      try {
        await ReactNativeBlobUtil.fs.unlink(filePath);
        console.log('[PDF Cleanup] Deleted temporary file:', filePath);
      } catch (error) {
        console.error('[PDF Cleanup] Error deleting file:', error);
      }
    }, 5000);
  } catch (error) {
    console.error('[PDF] Error in downloadAndShareCashPaymentPDF:', error);
    Alert.alert('Error', 'Failed to share the payment receipt. Please try again.');
  }
};

/**
 * Downloads and prints the cash payment receipt PDF
 */
export const downloadAndPrintCashPaymentPDF = async (contentId: string, travelBaseUrl?: string): Promise<void> => {
  try {
    const url = getCashPaymentPdfUrl(contentId, travelBaseUrl);
    const filename = `cash_payment_receipt_${contentId}`;

    // Download the PDF
    const filePath = await downloadPDF(url, filename);

    // Open for printing
    await printPDF(filePath);
  } catch (error) {
    console.error('[PDF] Error in downloadAndPrintCashPaymentPDF:', error);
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
  return `${apiBase}/${url}`;
};

/**
 * Downloads and opens a receipt PDF
 * Generic function for all receipt types (tickets, service fee, donation)
 */
export const downloadAndOpenReceipt = async (
  url: string,
  receiptType: 'ticket' | 'service_fee' | 'donation' | 'payment',
): Promise<void> => {
  try {
    const filename = `${receiptType}_receipt_${Date.now()}`;

    console.log('[Receipt Download] Starting download from:', url);

    // Download the PDF
    const filePath = await downloadPDF(url, filename);

    // Open the PDF
    await printPDF(filePath);

    // Clean up the file after a delay
    setTimeout(async () => {
      try {
        await ReactNativeBlobUtil.fs.unlink(filePath);
        console.log('[PDF Cleanup] Deleted temporary file:', filePath);
      } catch (error) {
        console.error('[PDF Cleanup] Error deleting file:', error);
      }
    }, 10000);
  } catch (error) {
    console.error(`[Receipt] Error downloading ${receiptType} receipt:`, error);
    Alert.alert('Error', `Failed to download the ${receiptType.replace('_', ' ')} receipt. Please try again.`);
  }
};

/**
 * Downloads and shares a receipt PDF
 * Generic function for sharing all receipt types
 */
export const downloadAndShareReceipt = async (
  url: string,
  receiptType: 'ticket' | 'service_fee' | 'donation' | 'payment',
): Promise<void> => {
  try {
    const filename = `${receiptType}_receipt_${Date.now()}`;

    // Download the PDF
    const filePath = await downloadPDF(url, filename);

    // Share the PDF
    const title = `${receiptType.replace('_', ' ')} Receipt`;
    await sharePDF(filePath, title);
  } catch (error) {
    console.error(`[Receipt] Error sharing ${receiptType} receipt:`, error);
  }
};

export const getTicketPdfUrl = (orderId: string, travelBaseUrl: string, ticketId?: string): string => {
  if (ticketId) {
    // Individual ticket URL (ASPX line 935-945)
    return `${travelBaseUrl}/CMSTemplates/VivaTravelASPX/data/common/theater-ticket.ashx?g=${orderId}&t=${ticketId}`;
  }
  // All tickets URL (ASPX line 372-374)
  return `${travelBaseUrl}/CMSTemplates/VivaTravelASPX/data/common/theater-ticket.ashx?g=${orderId}`;
};

export const getProductPdfUrl = (orderId: string, tellerBaseUrl: string, productId?: number): string => {
  if (productId) {
    // Individual product URL (ASPX line 1048)
    return `${tellerBaseUrl}/data/pub/products.ashx?orderId=${orderId}&productId=${productId}`;
  }
  // All products URL (ASPX line 408)
  return `${tellerBaseUrl}/data/pub/products.ashx?orderId=${orderId}`;
};

const downloadPrintAndCleanup = async (url: string, filename: string): Promise<void> => {
  const filePath = await downloadPDF(url, filename);
  await printPDF(filePath);
};

const downloadShareAndCleanup = async (url: string, filename: string): Promise<void> => {
  const filePath = await downloadPDF(url, filename);
  await sharePDF(filePath, filename);
};

export const downloadAndPrintTickets = async (
  contentId: string,
  travelBaseUrl: string,
  selectedTicketIds: string,
  printAll: boolean,
): Promise<void> => {
  try {
    if (printAll) {
      // Print all tickets in one PDF
      const url = getTicketPdfUrl(contentId, travelBaseUrl);
      await downloadPrintAndCleanup(url, `tickets_${contentId}`);
    } else {
      // Print selected tickets individually
      const url = getTicketPdfUrl(contentId, travelBaseUrl, selectedTicketIds);
      await downloadPrintAndCleanup(url, `ticket_${contentId}_${selectedTicketIds}`);
    }
  } catch (error) {
    throw error;
  }
};

export const downloadAndShareTickets = async (
  contentId: string,
  travelBaseUrl: string,
  selectedTicketIds: string,
  shareAll: boolean,
): Promise<void> => {
  try {
    if (shareAll) {
      // Share all tickets in one PDF
      const url = getTicketPdfUrl(contentId, travelBaseUrl);
      await downloadShareAndCleanup(url, `tickets_${contentId}`);
    } else {
      // Share selected tickets individually
      const url = getTicketPdfUrl(contentId, travelBaseUrl, selectedTicketIds);
      await downloadShareAndCleanup(url, `ticket_${contentId}_${selectedTicketIds}`);
    }
  } catch (error) {
    throw error;
  }
};

export const downloadAndPrintProducts = async (
  orderId: string,
  tellerBaseUrl: string,
  selectedProductIds: string,
  printAll: boolean,
): Promise<void> => {
  try {
    if (printAll) {
      // Print all products in one PDF
      const url = getProductPdfUrl(orderId, tellerBaseUrl);
      await downloadPrintAndCleanup(url, `products_${orderId}`);
    } else {
      // Print selected products individually
      const url = getProductPdfUrl(orderId, tellerBaseUrl, Number(selectedProductIds));
      await downloadPrintAndCleanup(url, `product_${orderId}_${selectedProductIds}`);
    }
  } catch (error) {
    throw error;
  }
};
