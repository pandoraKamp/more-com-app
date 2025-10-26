import { useNotificationsStore } from '@store';

import { deleteFcmToken } from '@api';

export const handleDeleteVisitorToken = async () => {
  const { visitorNotificationId, fcmToken } = useNotificationsStore.getState();

  if (!visitorNotificationId || !fcmToken) {
    return;
  }

  try {
    const result = await deleteFcmToken({ userId: visitorNotificationId, fcmToken: fcmToken });
    return result;
  } catch (error) {
    throw error;
  }
};
export default handleDeleteVisitorToken;
