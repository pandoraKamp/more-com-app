import { useCallback, useRef } from 'react';

/**
 * Returns a function with a stable identity that always runs the latest `fn`.
 * Use it for callbacks handed to memoized children (React.memo would otherwise be
 * defeated by a new function every render) when `fn` closes over changing state.
 */
export function useStableCallback<Args extends unknown[], R>(fn: (...args: Args) => R): (...args: Args) => R {
  const fnRef = useRef(fn);
  fnRef.current = fn;
  return useCallback((...args: Args) => fnRef.current(...args), []);
}
