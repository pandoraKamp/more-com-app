import { useRef, useState } from 'react';
import { useNavigation } from '@react-navigation/native';
import Toast from 'react-native-toast-message';

import { fetchEventQueues } from '../api/queue';
import { mapEventQueue } from '../mappings/getEventQueue';
import { hasPassedQueue } from '../helpers/queueClearance';
import { QueueToastTypes } from '../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { NATIVE_BOOKING_ROUTES } from '../constants/routes';

/** Where booking continues once the user may enter. */
export type QueueNext = { name: string; params?: object };

type OpenOptions = {
  /** Replace the current screen instead of pushing (e.g. a date switch inside the seat picker). */
  replace?: boolean;
};

/**
 * Queue-it gate in front of booking an event date (same flow as the PAO BC app).
 *
 * `openBooking(eventId, next)` asks the queue API about the date and then:
 * - not queued, or passed recently: continues to `next`;
 * - queued: opens the waiting room (QueueScreen), which continues to `next` when
 *   it's the user's turn;
 * - no usable answer: stays and shows "tickets not available".
 */
export function useQueueGate() {
  const navigation = useNavigation<any>();
  const [checking, setChecking] = useState(false);
  const checkingRef = useRef(false);

  const go = (route: QueueNext, replace?: boolean) =>
    replace ? navigation.replace(route.name, route.params) : navigation.navigate(route.name, route.params);

  const openBooking = async (eventId: string, next: QueueNext, { replace }: OpenOptions = {}) => {
    if (checkingRef.current) return;
    if (hasPassedQueue(eventId)) {
      go(next, replace);
      return;
    }

    checkingRef.current = true;
    setChecking(true);
    const queue = await fetchEventQueues([eventId])
      .then((items) => {
        const item = items.find((i) => i.eventId === eventId);
        return item ? mapEventQueue(item) : null;
      })
      .catch(() => null);
    checkingRef.current = false;
    setChecking(false);

    if (!queue) {
      // The toast translates text1.
      Toast.show(QueueToastTypes[TOAST_TYPES.ERROR]);
    } else if (!queue.isQueued) {
      go(next, replace);
    } else {
      go({ name: NATIVE_BOOKING_ROUTES.QUEUE, params: { queue, next } }, replace);
    }
  };

  return { openBooking, checking };
}
