import { useEffect, useState } from 'react';

type Options = {
  /** Delay before following `flag` from false to true. */
  onDelayMs?: number;
  /** Delay before following `flag` from true to false. */
  offDelayMs?: number;
};

/**
 * Follows `flag`, but switches on and/or off only after a delay — e.g. to wait for
 * an animation to finish before swapping content or z-order. An edge with no
 * delay applies in the same render.
 */
export function useDelayedFlag(flag: boolean, { onDelayMs = 0, offDelayMs = 0 }: Options = {}): boolean {
  const [delayed, setDelayed] = useState(flag);

  useEffect(() => {
    const delay = flag ? onDelayMs : offDelayMs;
    if (delay <= 0) {
      setDelayed(flag);
      return;
    }
    const id = setTimeout(() => setDelayed(flag), delay);
    return () => clearTimeout(id);
  }, [flag, onDelayMs, offDelayMs]);

  if (flag && onDelayMs <= 0) return true;
  if (!flag && offDelayMs <= 0) return false;
  return delayed;
}
