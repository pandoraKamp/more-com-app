import { useCallback, useEffect, useRef } from 'react';
import { logEvent } from '../helpers/analyticsHelper';

// How long the results must stay unchanged before the search counts as "done"
const SEARCH_SETTLE_MS = 2000;

type PendingSearch = { query: string; resultsCount: number };

/**
 * Logs one search_event per finished search instead of one per keystroke pause.
 * Search-as-you-type still hits the API on every debounce; only the analytics event waits.
 *
 * A search is logged when:
 * - the results stay unchanged for SEARCH_SETTLE_MS, or
 * - flush() is called (result tapped, screen left), whichever comes first.
 * The same query is not logged twice in a row.
 */
const useSearchAnalytics = () => {
  const pendingRef = useRef<PendingSearch | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastLoggedQueryRef = useRef<string | null>(null);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const flush = useCallback(() => {
    clearTimer();
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;

    const normalizedQuery = pending.query.trim().toLowerCase();
    if (!normalizedQuery || normalizedQuery === lastLoggedQueryRef.current) return;

    lastLoggedQueryRef.current = normalizedQuery;
    logEvent('search_event', {
      query: pending.query.trim(),
      results_count: pending.resultsCount,
    });
  }, []);

  /** Call with the query that was actually searched and its total results. */
  const trackSearchResults = useCallback(
    (query: string, resultsCount: number) => {
      pendingRef.current = { query, resultsCount };
      clearTimer();
      timerRef.current = setTimeout(flush, SEARCH_SETTLE_MS);
    },
    [flush],
  );

  /** Call when the input is cleared: the half-typed search is abandoned, not logged. */
  const cancelPendingSearch = useCallback(() => {
    clearTimer();
    pendingRef.current = null;
  }, []);

  // Log the last search if the screen unmounts before it settled
  useEffect(() => flush, [flush]);

  return { trackSearchResults, flushSearch: flush, cancelPendingSearch };
};

export default useSearchAnalytics;
