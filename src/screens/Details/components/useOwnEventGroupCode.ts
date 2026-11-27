import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';

import { useEventStore } from '@store';

/**
 * The event group this details screen was opened with. `selectedEventGroupCode` is global,
 * so pushing another event group (e.g. event → artist → another event) overwrites it for the
 * screens underneath. Each screen keeps the code it was opened with and puts it back when it
 * regains focus, which makes the details refetch for it.
 */
export const useOwnEventGroupCode = () => {
  // Cards set the code right before navigating, so it's already this screen's on mount.
  const [ownCode] = useState(() => useEventStore.getState().selectedEventGroupCode);

  useFocusEffect(
    useCallback(() => {
      const { selectedEventGroupCode, setSelectedEventGroupCode } = useEventStore.getState();
      if (ownCode && selectedEventGroupCode !== ownCode) setSelectedEventGroupCode(ownCode);
    }, [ownCode]),
  );

  return ownCode;
};
