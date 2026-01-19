import { Platform, Alert } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';
import Config from 'react-native-config';

/**
 * Generates the cash payment receipt PDF URL
 * Based on the ASPX invoice download endpoint
 */
export const getCashPaymentPdfUrl = (contentId: string, travelBaseUrl?: string): string => {
  const baseUrl = travelBaseUrl || Config.BASE_URL_HOME_API;
  return `${baseUrl}/cmstemplates/vivatravelaspx/data/common/invoiceDownload.ashx?g=${contentId}`;
};

/**
 * Downloads a PDF from a URL and returns the local file path
 */
export const downloadPDF = async (url: string, filename: string): Promise<string> => {
  try {
    const { dirs } = ReactNativeBlobUtil.fs;
    const downloadDir = Platform.OS === 'ios' ? dirs.DocumentDir : dirs.DownloadDir;
    const filePath = `${downloadDir}/${filename}.pdf`;

    console.log('[PDF Download] Starting download from:', url);
    console.log('[PDF Download] Saving to:', filePath);

    const response = await ReactNativeBlobUtil.config({
      path: filePath,
      fileCache: true,
    }).fetch('GET', url);

    const statusCode = response.info().status;

    if (statusCode === 200) {
      console.log('[PDF Download] Download successful:', filePath);
      return filePath;
    } else {
      throw new Error(`Failed to download PDF. Status code: ${statusCode}`);
    }
  } catch (error) {
    console.error('[PDF Download] Error downloading PDF:', error);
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
      // On iOS, open the PDF with share sheet which includes print option
      await ReactNativeBlobUtil.ios.openDocument(filePath);
    } else {
      // On Android, open the PDF with default PDF viewer
      await ReactNativeBlobUtil.android.actionViewIntent(filePath, 'application/pdf');
    }
  } catch (error) {
    console.error('[PDF Print] Error opening PDF:', error);
    throw error;
  }
};

/**
 * Downloads and shares the cash payment receipt PDF
 */
export const downloadAndShareCashPaymentPDF = async (
  contentId: string,
  travelBaseUrl?: string,
): Promise<void> => {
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
export const downloadAndPrintCashPaymentPDF = async (
  contentId: string,
  travelBaseUrl?: string,
): Promise<void> => {
  try {
    const url = getCashPaymentPdfUrl(contentId, travelBaseUrl);
    const filename = `cash_payment_receipt_${contentId}`;

    // Download the PDF
    const filePath = await downloadPDF(url, filename);

    // Open for printing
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
    console.error('[PDF] Error in downloadAndPrintCashPaymentPDF:', error);
    Alert.alert('Error', 'Failed to print the payment receipt. Please try again.');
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

    console.log('[Receipt Share] Starting download from:', url);

    // Download the PDF
    const filePath = await downloadPDF(url, filename);

    // Share the PDF
    const title = `${receiptType.replace('_', ' ')} Receipt`;
    await sharePDF(filePath, title);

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
    console.error(`[Receipt] Error sharing ${receiptType} receipt:`, error);
    Alert.alert('Error', `Failed to share the ${receiptType.replace('_', ' ')} receipt. Please try again.`);
  }
};
