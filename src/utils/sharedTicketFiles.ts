import { forceShareTokenRefresh, getShareFileRequest } from '../api/ticketShares';
import { downloadPDF, savePDFToDownloads, sharePDF } from './pdfHelpers';

// D9: the shared PDF is authorised by the bearer alone; the manual Cookie header is never sent.
const PDF_ACCEPT = { Accept: 'application/pdf,*/*' };

const isForbidden = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { status?: unknown }).status === 403;

const downloadOnce = async (shareId: string, ticketIds: string[], filename: string): Promise<string> => {
  const { url, headers } = await getShareFileRequest(shareId, 'download', ticketIds);
  return downloadPDF(url, filename, 3, { ...PDF_ACCEPT, ...headers });
};

/** A 403 refreshes the token and retries once; the request is rebuilt because its headers hold the old token. */
const downloadSharedTickets = async (shareId: string, ticketIds: string[], filename: string): Promise<string> => {
  try {
    return await downloadOnce(shareId, ticketIds, filename);
  } catch (error) {
    if (!isForbidden(error)) throw error;
  }
  await forceShareTokenRefresh();
  return downloadOnce(shareId, ticketIds, filename);
};

const sharedTicketsFilename = (ticketIds: string[]) => `shared_tickets_${ticketIds.join('_')}`;

export const downloadAndShareSharedTickets = async (shareId: string, ticketIds: string[]): Promise<boolean> => {
  const filename = sharedTicketsFilename(ticketIds);
  const filePath = await downloadSharedTickets(shareId, ticketIds, filename);
  return sharePDF(filePath, filename);
};

/** Saves to the Downloads folder (Android only), as downloadAndSaveTickets does. */
export const downloadAndSaveSharedTickets = async (shareId: string, ticketIds: string[]): Promise<boolean> => {
  const filename = sharedTicketsFilename(ticketIds);
  const filePath = await downloadSharedTickets(shareId, ticketIds, filename);
  return savePDFToDownloads(filePath, filename);
};
