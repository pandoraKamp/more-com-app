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

export type AvailableCountries = 'GR' | 'CY' | 'BE' | 'BG' | 'HR' | 'LU' | 'NL' | 'PT' | 'RO';

type UserStore = {
  user?: User;
  selectedLanguage: ILanguage;
  setSelectedLanguage: (langCode: ILanguage) => void;
  selectedCountry: AvailableCountries;
  setSelectedCountry: (country: AvailableCountries) => void;
  fetchUserStatus: typeof StatusType;
  updateUserStatus: typeof StatusType;
  setUser: (user: User | undefined) => void;
  setFetchUserStatus: (status: typeof StatusType) => void;
  setUpdateUserStatus: (status: typeof StatusType) => void;
  isHuaweiDevice: boolean;
  setIsHuaweiDevice: (isHuawei: boolean) => void;
  currentUrl: string;
  setCurrentUrl: (url: string) => void;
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
      selectedCountry: null,
      setSelectedCountry: (country) => set({ selectedCountry: country }),
      setSelectedLanguage: (lang) => set({ selectedLanguage: lang }),
      fetchUserStatus: StatusType.IDLE,
      updateUserStatus: StatusType.IDLE,
      setUser: (user) => set({ user }),
      setFetchUserStatus: (status) => set({ fetchUserStatus: status }),
      setUpdateUserStatus: (status) => set({ updateUserStatus: status }),
      isHuaweiDevice: false,
      setIsHuaweiDevice: (isHuawei) => set({ isHuaweiDevice: isHuawei }),
      currentUrl: '',
      setCurrentUrl: (url) => set({ currentUrl: url }),
    }),
    {
      name: 'user-store',
      storage: createJSONStorage(() => mmkvStorage),
      partialize: (state) => ({ selectedLanguage: state.selectedLanguage, selectedCountry: state.selectedCountry }),
    },
  ),
);
