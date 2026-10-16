import { Entity, NotificationEntity } from 'types/notifications';

type GuestReadOptions = {
  isGuest: boolean;
  guestReadNotificationIds: number[];
};

export const mapNotificationData = (
  notifications: NotificationEntity[],
  guestOptions?: GuestReadOptions,
): { finalNotifications: Entity<NotificationEntity> } => {
  if (!notifications || notifications.length === 0)
    return {
      byId: {},
      ids: [],
    };

  let finalNotifications = {
    byId: {},
    ids: [],
  };

  notifications.map((notification: NotificationEntity) => {
    if (!finalNotifications.byId[notification.id]) {
      // For guests, check if the notification has been read locally
      const isReadLocally =
        guestOptions?.isGuest && guestOptions?.guestReadNotificationIds?.includes(notification.id);

      finalNotifications.byId = {
        ...finalNotifications.byId,

        [notification.id]: {
          id: notification.id,
          content: {
            title: notification.content.title,
            body: notification.content.body?.trimStart(),
            buttonText: notification.content.buttonText,
            buttonUrl: notification.content.buttonUrl,
            bannerImageUrl: notification.content.bannerImageUrl,
            previewImageUrl: notification.content.previewImageUrl,
            redirectImmediately: notification.content.redirectImmediately,
          },
          // For guests, use local read status; for logged-in users, use API response
          read: isReadLocally || notification.read,
          readPreview: notification.readPreview,
          dateSent: notification.dateSent,
        },
      };
      finalNotifications.ids = [...finalNotifications.ids, notification.id];
    }
  });
  return finalNotifications;
};

export const mapSelectedNotificationData = (
  notification: NotificationEntity,
): { finalNotification: NotificationEntity } => {
  if (!notification) return {};

  let finalNotification = {};

  finalNotification = {
    id: notification.id,
    content: {
      title: notification.content.title,
      body: notification.content.body?.trimStart(),
      buttonText: notification.content.buttonText,
      buttonUrl: notification.content.buttonUrl,
      bannerImageUrl: notification.content.bannerImageUrl,
      previewImageUrl: notification.content.previewImageUrl,
      redirectImmediately: notification.content.redirectImmediately,
      deeplinkURL: notification.content.deeplinkUrl,
    },
    read: notification.read,
    readPreview: notification.readPreview,
    dateSent: notification.dateSent,
  };
  return finalNotification;
};
