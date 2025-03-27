import { create } from 'zustand';

import { User, StatusType } from '@types';
import { ILanguage } from '@transifex/native';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';

const userStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

const mmkvStorage: StateStorage = {
  setItem: (name, value) => {
    return userStorage.set(name, value);
  },
  getItem: (name) => {
    const value = userStorage.getString(name);
    return value ?? null;
  },
  removeItem: (name) => {
    return userStorage.delete(name);
  },
};

type UserStore = {
  user?: User;
  selectedLanguage: ILanguage;
  setSelectedLanguage: (langCode: ILanguage) => void;
  fetchUserStatus: typeof StatusType;
  updateUserStatus: typeof StatusType;
  setUser: (user: User | undefined) => void;
  setFetchUserStatus: (status: typeof StatusType) => void;
  setUpdateUserStatus: (status: typeof StatusType) => void;
};

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      user: undefined,
      selectedLanguage: {
        code: '',
        localized_name: '',
        name: '',
        rtl: false,
      },
      setSelectedLanguage: (lang) => set({ selectedLanguage: lang }),
      fetchUserStatus: StatusType.IDLE,
      updateUserStatus: StatusType.IDLE,
      setUser: (user) => set({ user }),
      setFetchUserStatus: (status) => set({ fetchUserStatus: status }),
      setUpdateUserStatus: (status) => set({ updateUserStatus: status }),
    }),
    {
      name: 'user-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({ selectedLanguage: state.selectedLanguage }),
    },
  ),
);
