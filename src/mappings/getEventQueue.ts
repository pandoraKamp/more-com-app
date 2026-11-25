import Config from 'react-native-config';

import type {
  MappedEventQueue,
  QueueItClientConfig,
  QueueItIntegration,
  QueueItTrigger,
  QueueItTriggerPart,
} from '../types/queue';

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

// ─── Matching an event against the integration config ──────────────────────────
// Same rules as Queue-it's JS client, restricted to what the app knows: the
// event id the web exposes as the JS variable `eventId`.

const EVENT_ID_VARIABLE = 'eventid';

function evaluatePart(part: QueueItTriggerPart, eventId: string): boolean {
  if (part.validatorType !== 'JSVariableValidator' || part.variableName?.toLowerCase() !== EVENT_ID_VARIABLE) {
    // A validator the app can't evaluate (URL, cookie, user agent…) never matches.
    return false;
  }
  const norm = (v: string) => (part.isIgnoreCase ? v.toLowerCase() : v);
  const value = norm(eventId);
  const single = norm(part.valueToCompare ?? '');
  const many = (part.valuesToCompare ?? []).map(norm);
  let result: boolean;
  switch (part.operator) {
    case 'Equals':
      result = value === single;
      break;
    case 'Contains':
      result = single !== '' && value.includes(single);
      break;
    case 'EqualsAny':
      result = many.includes(value);
      break;
    case 'ContainsAny':
      result = many.some((m) => m !== '' && value.includes(m));
      break;
    default:
      return false;
  }
  return part.isNegative ? !result : result;
}

function evaluateTrigger(trigger: QueueItTrigger, eventId: string): boolean {
  const results = trigger.triggerParts.map((part) => evaluatePart(part, eventId));
  return trigger.logicalOperator === 'And' ? results.every(Boolean) : results.some(Boolean);
}

/** The first integration whose triggers match the event (any trigger matching is enough). */
function matchIntegration(config: QueueItClientConfig, eventId: string): QueueItIntegration | null {
  return (
    config.integrations.find((integration) => integration.triggers.some((t) => evaluateTrigger(t, eventId))) ?? null
  );
}

/**
 * Where Queue-it sends the user when it's their turn. The app intercepts it in
 * the WebView, so it never loads; a dedicated path so no link on the waiting
 * room page is mistaken for it.
 */
function returnUrlFor(eventId: string): string {
  return `${Config.BASE_URL_HOME}/app-queue-return?eventId=${encodeURIComponent(eventId)}`;
}

/**
 * Whether booking `eventId` (our date's numeric id) goes through a waiting room,
 * per Queue-it's integration config. Only actionType "Queue" queues; a first
 * match with "Ignore"/"Cancel" lets the user through.
 */
export function mapEventQueue(config: QueueItClientConfig, eventId: string): MappedEventQueue {
  const integration = matchIntegration(config, eventId);
  if (!integration || integration.actionType !== 'Queue') return { eventId, isQueued: false };
  const returnUrl = returnUrlFor(eventId);
  const query = [
    `c=${encodeURIComponent(config.customerId)}`,
    `e=${encodeURIComponent(integration.eventId)}`,
    `t=${encodeURIComponent(returnUrl)}`,
  ];
  const domain = integration.queueDomain || `${config.customerId}.queue-it.net`;
  return {
    eventId,
    isQueued: true,
    waitingRoomUrl: `https://${domain}/?${query.join('&')}`,
    returnUrl,
    validityMinutes: integration.validity > 0 ? integration.validity : null,
  };
}

// ─── Leaving the waiting room ───────────────────────────────────────────────────

const trimSlash = (path: string) => (path.endsWith('/') ? path.slice(0, -1) : path);

/**
 * True once the waiting room hands the user back: it navigated off the waiting
 * room's host to the return URL, or to any URL carrying a queueittoken (also
 * prefixed, e.g. with the integration's queryStringPrefix).
 */
export function isQueueExitUrl(waitingRoomUrl: string, returnUrl: string | null, rawUrl: string): boolean {
  const url = parseUrl(rawUrl);
  if (!url || url.host === parseUrl(waitingRoomUrl)?.host) return false;
  const target = parseUrl(returnUrl);
  if (target && url.host === target.host && trimSlash(url.path) === trimSlash(target.path)) return true;
  return url.queryKeys.some((key) => key.toLowerCase().endsWith(QUEUE_IT_TOKEN_PARAM));
}
