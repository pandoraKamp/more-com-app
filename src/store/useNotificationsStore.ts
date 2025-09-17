import { create } from 'zustand';

import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { Entity } from 'types/events';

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
  unreadNotifications: number;
  setUnreadNotifications: (count: number) => void;
  notifications: {
    byId: Record<number, any>;
    ids: number[];
  };
  setNotifications: (notifications: { notifications: Entity<any> }) => void;
};

export const useNotificationsStore = create<NotificationsStore>()(
  persist(
    (set) => ({
      notificationId: '',
      setNotificationId: (notificationId) => set({ notificationId: notificationId }),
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
    }),
    {
      name: 'user-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({
        notificationId: state.notificationId,
      }),
    },
  ),
);
