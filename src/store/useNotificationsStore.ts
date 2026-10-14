import { create } from 'zustand';

import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { Entity } from 'types/events';
import { NotificationEntity } from 'types/notifications';

const notificationStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

const mmkvStorage: StateStorage = {
  setItem: (name, value) => {
    return notificationStorage.set(name, value);
  },
  getItem: (name) => {
    const value = notificationStorage.getString(name);
    return value ?? null;
  },
  removeItem: (name) => {
    return notificationStorage.delete(name);
  },
};

type NotificationsStore = {
  notificationId: string;
  setNotificationId: (notificationId: string) => void;
  fcmToken: string;
  setFcmToken: (fcmToken: string) => void;
  visitorNotificationId: string;
  setVisitorNotificationId: (visitorNotificationId: string) => void;
  unreadNotifications: number;
  setUnreadNotifications: (count: number) => void;
  notifications: {
    byId: Record<number, any>;
    ids: number[];
  };
  setNotifications: (notifications: { notifications: Entity<any> }) => void;
  selectedNotification: NotificationEntity;
  setSelectedNotification: (notification: NotificationEntity) => void;
  // Guest-specific notification state (to avoid DB writes)
  guestLastMenuOpenedAt: string | null;
  setGuestLastMenuOpenedAt: (date: string | null) => void;
  guestReadNotificationIds: number[];
  addGuestReadNotificationId: (id: number) => void;
  clearGuestNotificationState: () => void;
};

export const useNotificationsStore = create<NotificationsStore>()(
  persist(
    (set) => ({
      notificationId: null,
      setNotificationId: (notificationId) => set({ notificationId: notificationId }),
      fcmToken: null,
      setFcmToken: (fcmToken) => set({ fcmToken: fcmToken }),
      visitorNotificationId: null,
      setVisitorNotificationId: (visitorNotificationId: string) => set({ visitorNotificationId }),
      unreadNotifications: 0,
      setUnreadNotifications: (count) => set({ unreadNotifications: count }),
      notifications: {
        byId: {},
        ids: [],
      },
      setNotifications: (notifications) =>
        set(() => ({
          notifications,
        })),
      selectedNotification: null,
      setSelectedNotification: (notification) => set({ selectedNotification: notification }),
      // Guest-specific notification state
      guestLastMenuOpenedAt: null,
      setGuestLastMenuOpenedAt: (date) => set({ guestLastMenuOpenedAt: date }),
      guestReadNotificationIds: [],
      addGuestReadNotificationId: (id) =>
        set((state) => ({
          guestReadNotificationIds: state.guestReadNotificationIds.includes(id)
            ? state.guestReadNotificationIds
            : [...state.guestReadNotificationIds, id],
        })),
      clearGuestNotificationState: () =>
        set({
          guestLastMenuOpenedAt: null,
          guestReadNotificationIds: [],
        }),
    }),
    {
      name: 'notification-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({
        notificationId: state.notificationId,
        visitorNotificationId: state.visitorNotificationId,
        fcmToken: state.fcmToken,
        guestLastMenuOpenedAt: state.guestLastMenuOpenedAt,
        guestReadNotificationIds: state.guestReadNotificationIds,
      }),
    },
  ),
);
