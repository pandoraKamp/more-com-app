import { create } from 'zustand';

import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { Entity } from 'types/events';
import { NotificationEntity } from 'types/notifications';
import { NotificationPreference } from '../api/notifications';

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
  forYouEnabled: boolean;
  setForYouEnabled: (enabled: boolean) => void;
  promotionEnabled: boolean;
  setPromotionEnabled: (enabled: boolean) => void;
  preferences: NotificationPreference[];
  setPreferences: (preferences: NotificationPreference[]) => void;
  updatePreferencePush: (label: string, push: boolean) => void;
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
      forYouEnabled: false,
      setForYouEnabled: (enabled) => set({ forYouEnabled: enabled }),
      promotionEnabled: false,
      setPromotionEnabled: (enabled) => set({ promotionEnabled: enabled }),
      preferences: [],
      setPreferences: (preferences) => set({ preferences }),
      updatePreferencePush: (label, push) =>
        set((state) => ({
          preferences: state.preferences.map((pref) =>
            pref.label === label ? { ...pref, push } : pref,
          ),
        })),
    }),
    {
      name: 'notification-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({
        notificationId: state.notificationId,
        visitorNotificationId: state.visitorNotificationId,
        fcmToken: state.fcmToken,
      }),
    },
  ),
);
