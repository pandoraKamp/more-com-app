/**
 * Types for Queue-it's client-side integration config (api/queue.ts):
 * https://assets.queue-it.net/more/integrationconfig/javascript/queueclientConfig.js
 *
 * The same config the web's Queue-it JS client runs; mappings/getEventQueue.ts
 * matches an event against it.
 */

export interface QueueItTriggerPart {
  /** Equals, Contains, EqualsAny, ContainsAny. */
  operator: string;
  valueToCompare?: string | null;
  /** For the *Any operators. */
  valuesToCompare?: string[] | null;
  /** The app evaluates JSVariableValidator on `eventId` only; other validators never match. */
  validatorType: string;
  variableName?: string | null;
  isNegative: boolean;
  isIgnoreCase: boolean;
}

export interface QueueItTrigger {
  triggerParts: QueueItTriggerPart[];
  logicalOperator: 'And' | 'Or' | string;
}

export interface QueueItIntegration {
  name: string;
  /** Queue sends matching events to the waiting room; Ignore/Cancel don't. */
  actionType: 'Queue' | 'Ignore' | 'Cancel' | string;
  /** Queue-it waiting room (event) ID. */
  eventId: string;
  queueDomain: string;
  /** Minutes a pass is valid. */
  validity: number;
  extendValidity: boolean;
  redirectLogic: string;
  /** Prefix of the Queue-it query parameters on the return URL (e.g. "qit"). */
  queryStringPrefix?: string | null;
  removeTokenFromUrl?: boolean;
  cookieDomain?: string;
  isCookieSecure?: boolean;
  triggers: QueueItTrigger[];
}

export interface QueueItClientConfig {
  customerId: string;
  integrations: QueueItIntegration[];
}

export type MappedEventQueue =
  | { eventId: string; isQueued: false }
  | {
      /** Our event (date) id, not Queue-it's. */
      eventId: string;
      isQueued: true;
      waitingRoomUrl: string;
      /** Where Queue-it sends the user when it's their turn (the app intercepts it). */
      returnUrl: string;
      validityMinutes: number | null;
    };
