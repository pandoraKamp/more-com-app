import axios from 'axios';
import Config from 'react-native-config';

import type { EventQueueDto, EventQueuesResponse } from '../types/queue';

/**
 * Waiting room state for the given events. Plain axios, not httpClient: the
 * queue API is a separate service, so the user's more.com token isn't sent to it.
 */
export const fetchEventQueues = async (eventIds: string[]): Promise<EventQueueDto[]> => {
  const clientId = Config.QUEUE_API_CLIENT_ID;
  const response = await axios.get<EventQueuesResponse>(`${Config.QUEUE_API_URL}/queues`, {
    params: { eventId: eventIds.join(',') },
    headers: clientId ? { 'X-Client-Id': clientId } : undefined,
    timeout: 15000,
  });
  return response.data.data.items;
};
