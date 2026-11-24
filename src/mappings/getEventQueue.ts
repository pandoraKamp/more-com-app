import type { EventQueueDto, MappedEventQueue } from '../types/queue';

const QUEUE_IT_TOKEN_PARAM = 'queueittoken';

type ParsedUrl = { host: string; path: string; queryKeys: string[] };

// React Native's URL/URLSearchParams don't implement host/searchParams, so parse
// just the parts needed here.
const URL_PATTERN = /^https?:\/\/([^/?#]+)([^?#]*)(?:\?([^#]*))?/i;

/** Host, path and query keys of an absolute http(s) URL, or null. */
function parseUrl(raw?: string | null): ParsedUrl | null {
  const match = raw ? URL_PATTERN.exec(raw) : null;
  if (!match) return null;
  const [, host, path, query = ''] = match;
  const queryKeys = query
    .split('&')
    .filter(Boolean)
    .map((pair) => {
      const key = pair.split('=')[0];
      try {
        return decodeURIComponent(key);
      } catch {
        return key;
      }
    });
  return { host: host.toLowerCase(), path, queryKeys };
}

/** The waiting room URL when the API sends only its parts. */
function buildWaitingRoomUrl(dto: EventQueueDto): string | null {
  const { customerId, queueId, queueDomain, returnUrl } = dto;
  if (!customerId || !queueId) return null;
  const query = [`c=${encodeURIComponent(customerId)}`, `e=${encodeURIComponent(queueId)}`];
  if (returnUrl) query.push(`t=${encodeURIComponent(returnUrl)}`);
  return `https://${queueDomain || `${customerId}.queue-it.net`}/?${query.join('&')}`;
}

/**
 * The API's answer for one event, or null when it says the event is queued but
 * gives no usable waiting room (treated as "unavailable").
 */
export function mapEventQueue(dto: EventQueueDto): MappedEventQueue | null {
  if (!dto.queue) return { eventId: dto.eventId, isQueued: false };
  const waitingRoomUrl = (parseUrl(dto.queueUrl) && dto.queueUrl) || buildWaitingRoomUrl(dto);
  if (!waitingRoomUrl) {
    console.warn(`queue for event ${dto.eventId} has no usable waiting room url`);
    return null;
  }
  const validity = dto.validityMinutes;
  return {
    eventId: dto.eventId,
    isQueued: true,
    waitingRoomUrl,
    returnUrl: (parseUrl(dto.returnUrl) && dto.returnUrl) || null,
    validityMinutes: validity != null && validity > 0 ? validity : null,
  };
}

const trimSlash = (path: string) => (path.endsWith('/') ? path.slice(0, -1) : path);

/**
 * True once the waiting room hands the user back: it navigated off the waiting
 * room's host to the return URL, or to any URL carrying a queueittoken.
 */
export function isQueueExitUrl(waitingRoomUrl: string, returnUrl: string | null, rawUrl: string): boolean {
  const url = parseUrl(rawUrl);
  if (!url || url.host === parseUrl(waitingRoomUrl)?.host) return false;
  const target = parseUrl(returnUrl);
  if (target && url.host === target.host && trimSlash(url.path) === trimSlash(target.path)) return true;
  return url.queryKeys.some((key) => key.toLowerCase() === QUEUE_IT_TOKEN_PARAM);
}
