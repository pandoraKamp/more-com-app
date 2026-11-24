/**
 * Types for the Queue-it waiting room API (api/queue.ts), the same contract the
 * PAO BC app uses: GET {QUEUE_API_URL}/queues?eventId=1,2,3.
 *
 * Raw interfaces mirror the API response; MappedEventQueue is produced by
 * mappings/getEventQueue.ts.
 */

export interface EventQueueDto {
  /** The event's numeric id, as a string (MappedEventDate.eventId). */
  eventId: string;
  /** True when the event is behind a waiting room. */
  queue: boolean;
  action?: string | null;
  /** Queue-it event ID or alias. */
  queueId?: string | null;
  customerId?: string | null;
  /** Custom waiting room domain; defaults to {customerId}.queue-it.net. */
  queueDomain?: string | null;
  /** Full waiting room URL; when missing it's built from customerId/queueId/queueDomain. */
  queueUrl?: string | null;
  name?: string | null;
  /** How long a pass is valid; no value = for the rest of the session. */
  validityMinutes?: number | null;
  /** Where Queue-it sends the user when it's their turn. */
  returnUrl?: string | null;
}

export interface EventQueuesResponse {
  data: {
    items: EventQueueDto[];
    updatedAt?: string | null;
  };
}

export type MappedEventQueue =
  | { eventId: string; isQueued: false }
  | {
      eventId: string;
      isQueued: true;
      waitingRoomUrl: string;
      returnUrl: string | null;
      validityMinutes: number | null;
    };
