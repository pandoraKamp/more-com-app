import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { useEventStore } from '@store';

/**
 * The event group this details screen was opened with. `selectedEventGroupCode` is global,
 * so pushing another event group (e.g. event → artist → another event) overwrites it for the
 * screens underneath. Each screen keeps the code it was opened with and puts it back when it
 * regains focus, which makes the details refetch for it.
 *
 * When opened by URL slug (`eventUrl`), the store still holds whatever was selected before, so
 * the screen starts without a code and claims one once the slug is resolved (`claimCode`).
 */
export const useOwnEventGroupCode = (eventUrl?: string) => {
  // Cards set the code right before navigating, so it's already this screen's on mount.
  const [ownCode, setOwnCode] = useState<string | null>(() =>
    eventUrl ? null : useEventStore.getState().selectedEventGroupCode,
  );
  // A new deeplink can land on this same screen with different params: drop the old code so the
  // new URL gets resolved.
  const [ownUrl, setOwnUrl] = useState(eventUrl);
  if (ownUrl !== eventUrl) {
    setOwnUrl(eventUrl);
    if (eventUrl) setOwnCode(null);
  }

  useFocusEffect(
    useCallback(() => {
      const { selectedEventGroupCode, setSelectedEventGroupCode } = useEventStore.getState();
      if (ownCode && selectedEventGroupCode !== ownCode) setSelectedEventGroupCode(ownCode);
    }, [ownCode]),
  );

  const claimCode = useCallback((code: string) => {
    setOwnCode(code);
    useEventStore.getState().setSelectedEventGroupCode(code);
  }, []);

  return { ownCode, claimCode };
};
