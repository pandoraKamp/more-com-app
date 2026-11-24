/**
 * Events whose Queue-it waiting room the user has passed, so booking them again
 * doesn't queue again. In memory: a new app session queues again.
 */

/** eventId → when the pass expires (Infinity = for the rest of the session). */
const passes = new Map<string, number>();

export function markQueuePassed(eventId: string, validityMinutes: number | null): void {
  passes.set(eventId, validityMinutes != null ? Date.now() + validityMinutes * 60_000 : Infinity);
}

export function hasPassedQueue(eventId: string): boolean {
  const expiresAt = passes.get(eventId);
  return expiresAt != null && Date.now() < expiresAt;
}
