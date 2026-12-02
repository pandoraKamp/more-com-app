import axios, { AxiosRequestConfig } from 'axios';
import Config from 'react-native-config';
import { useAuthStore, useUserStore } from '@store';
import {
  getRefreshPromise,
  isCurrentlyRefreshing,
  setRefreshPromise,
  setRefreshing,
  waitForRefresh,
} from './tokenRefreshManager';
import { logEvent } from '../helpers/analyticsHelper';
import { toShareLang } from '../helpers/ticketShareRules';
import {
  parseAcceptShareId,
  parseGoogleWalletUrl,
  parseInvite,
  parseShareLinkUrl,
  parseShareStatus,
  parseSharedOrder,
  parseSharedTickets,
  toShareErrorCode,
} from '../mappings/getTicketShares';
import { holderFailureParams, parseTicketHolderForm } from '../mappings/getTicketHolder';
import { OrderTicket } from '../types/orderDetails';
import type { HolderAttribute, TicketHolderForm } from './ticketHolder';
import { SHARE_ERROR, ShareErrorCode, ShareInvite, ShareStatus, SharedOrder } from '../types/ticketShares';

const baseUrl = () => `${Config.BASE_URL_HOME_API}/_api/ticket-shares`;
const TOKEN_BUFFER_MS = 60 * 1000;

export class ShareApiError extends Error {
  readonly status: number | null;
  readonly code: ShareErrorCode | null;
  /** The refused answer's body, which the holder sheet maps (310xx); never logged. */
  readonly data: unknown;

  constructor(status: number | null, code: ShareErrorCode | null, data?: unknown) {
    super(`Ticket share request failed (status ${status ?? 'none'}, code ${code ?? 'none'})`);
    this.name = 'ShareApiError';
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

interface ShareRequest {
  method: 'GET' | 'POST';
  path: string;
  data?: unknown;
  headers?: Record<string, string>;
  /** The route answers 204 with no body on success. */
  noContent?: boolean;
}

type ShareConfig = AxiosRequestConfig & { skipAuthInterceptor: boolean; _retry: boolean };

const isTokenExpiring = (expirationDate?: string): boolean => {
  if (!expirationDate) return true;
  return new Date(expirationDate).getTime() - Date.now() < TOKEN_BUFFER_MS;
};

/** Refreshes the bearer token; concurrent callers share one refresh through the token refresh manager. */
export const forceShareTokenRefresh = async (): Promise<void> => {
  if (isCurrentlyRefreshing()) {
    await getRefreshPromise();
    return;
  }
  setRefreshing(true);
  const refreshing = useAuthStore
    .getState()
    .refresh()
    .finally(() => setRefreshing(false));
  setRefreshPromise(refreshing);
  await refreshing;
};

/** Waits for a running refresh, then refreshes first when a signed-in token is about to expire. */
const prepareToken = async (): Promise<void> => {
  await waitForRefresh();
  const tokens = useAuthStore.getState().tokens;
  if (tokens && isTokenExpiring(tokens.accessTokenExpirationDate)) {
    await forceShareTokenRefresh();
  }
};

const bearerHeaders = (): Record<string, string> => {
  const token = useAuthStore.getState().tokens?.accessToken;
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const currentLang = () => toShareLang(useUserStore.getState().selectedLanguage?.code);

const buildConfig = ({ method, path, data, headers }: ShareRequest): ShareConfig => {
  const cfg: ShareConfig = {
    method,
    url: `${baseUrl()}/${path}`,
    params: { lang: currentLang() },
    headers: { ...headers, ...bearerHeaders() },
    withCredentials: false,
    skipAuthInterceptor: true,
    _retry: true,
  };
  if (data !== undefined) cfg.data = data;
  return cfg;
};

const send = async (req: ShareRequest): Promise<unknown> => {
  let response;
  try {
    response = await axios.request(buildConfig(req));
  } catch (error) {
    const failed = axios.isAxiosError(error) ? error.response : undefined;
    throw new ShareApiError(failed?.status ?? null, toShareErrorCode(failed?.data), failed?.data);
  }
  if (req.noContent && response.status === 204) return null;
  // An HTML login page can come back as 200 data; the mappers would read it as an empty answer.
  if (response.data === null || typeof response.data !== 'object') throw new ShareApiError(response.status, null);
  return response.data;
};

const isNotSignedIn = (error: unknown): boolean =>
  error instanceof ShareApiError && error.status === 403 && error.code === SHARE_ERROR.NOT_SIGNED_IN;

/** Sends one share call; on a first 403 "not signed in" it refreshes the token and repeats the call once. */
const request = async (req: ShareRequest): Promise<unknown> => {
  await prepareToken();
  try {
    try {
      return await send(req);
    } catch (error) {
      if (!isNotSignedIn(error)) throw error;
    }
    await forceShareTokenRefresh();
    return await send(req);
  } catch (error) {
    if (error instanceof ShareApiError) {
      logEvent('ticket_share_failed', { status: error.status, error_code: error.code });
    }
    throw error;
  }
};

export const getShareStatus = async (contentId: string): Promise<ShareStatus> =>
  parseShareStatus(await request({ method: 'GET', path: `order/${contentId}` }));

export const createEmailShare = async (contentId: string, ticketIds: string[], email: string): Promise<void> => {
  await request({
    method: 'POST',
    path: `order/${contentId}`,
    data: { ticketIds: ticketIds.map(Number), channel: 'email', email },
  });
};

export const createLinkShare = async (contentId: string, ticketIds: string[]): Promise<string> =>
  parseShareLinkUrl(
    await request({
      method: 'POST',
      path: `order/${contentId}`,
      data: { ticketIds: ticketIds.map(Number), channel: 'link', email: null },
    }),
  );

export const cancelTicketShare = async (contentId: string, ticketId: string): Promise<void> => {
  await request({ method: 'POST', path: `order/${contentId}/tickets/${ticketId}/cancel` });
};

export const getInvite = async (token: string): Promise<ShareInvite> =>
  parseInvite(await request({ method: 'GET', path: 'invite/current', headers: { 'X-Share-Token': token } }));

export const acceptInvite = async (token: string, inviteKey: string): Promise<string> =>
  parseAcceptShareId(
    await request({
      method: 'POST',
      path: 'invite/current/accept',
      data: { inviteKey },
      headers: { 'X-Share-Token': token },
    }),
  );

export const getSharedOrder = async (shareId: string): Promise<SharedOrder> =>
  parseSharedOrder(await request({ method: 'GET', path: `${shareId}/order` }));

export const getSharedTickets = async (shareId: string): Promise<OrderTicket[]> =>
  parseSharedTickets(await request({ method: 'POST', path: `${shareId}/tickets` }));

const holderPath = (shareId: string, ticketId: number) => `${shareId}/tickets/${ticketId}/holder`;

/** The holder form of one ticket the recipient holds; the same body as the buyer's holder GET. */
export const getSharedHolderForm = async (shareId: string, ticketId: number): Promise<TicketHolderForm> => {
  try {
    return parseTicketHolderForm(await request({ method: 'GET', path: holderPath(shareId, ticketId) }), ticketId);
  } catch (error) {
    logEvent('ticket_holder_load_failed', holderFailureParams(error));
    throw error;
  }
};

/** Saves the holder details of one ticket the recipient holds; the first save of either side wins (31003). */
export const saveSharedHolder = async (
  shareId: string,
  ticketId: number,
  attributes: HolderAttribute[],
): Promise<void> => {
  try {
    await request({ method: 'POST', path: holderPath(shareId, ticketId), data: { attributes }, noContent: true });
  } catch (error) {
    logEvent('ticket_holder_save_failed', holderFailureParams(error));
    throw error;
  }
};

export const getSharedGoogleWalletUrl = async (shareId: string, ticketId: string): Promise<string> => {
  const body = (await request({ method: 'GET', path: `${shareId}/wallet/google/${ticketId}` })) as { url?: unknown };
  return parseGoogleWalletUrl(body.url);
};

/** Builds an authorised file request for a native download; nothing is sent here. */
export const getShareFileRequest = async (
  shareId: string,
  kind: 'apple' | 'download',
  ticketIds: string[],
): Promise<{ url: string; headers: Record<string, string> }> => {
  await prepareToken();
  const lang = currentLang();
  const path =
    kind === 'apple'
      ? `${shareId}/wallet/apple/${ticketIds[0]}?lang=${lang}`
      : `${shareId}/download?ticketIds=${ticketIds.join(',')}&lang=${lang}`;
  return { url: `${baseUrl()}/${path}`, headers: bearerHeaders() };
};
