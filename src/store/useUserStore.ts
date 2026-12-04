import { create } from 'zustand';

import { City, User, StatusType } from '@types';
import { ILanguage } from '@transifex/native';
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware';
import { MMKV } from 'react-native-mmkv';
import { reactotronZustand } from '../config/ReactotronZustand';

const userStorage = new MMKV({
  id: 'token-storage',
  encryptionKey: 'to_be_replaced',
});

const mmkvStorage: StateStorage = {
  setItem: (name, value) => {
    try {
      return userStorage.set(name, value);
    } catch (e) {
      console.warn(`[user-store] MMKV setItem failed for key "${name}":`, e);
    }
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
  isUserLoading: boolean;
  setIsUserLoading: (lading: boolean) => void;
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
  fontScale: number;
  setFontScale: (fontScale: number) => void;
  currentUrl: string;
  setCurrentUrl: (url: string) => void;
  hasSelectedLanguage: boolean;
  setHasSelectedLanguage: (selected: boolean) => void;
  hasAcceptedTerms: boolean;
  setHasAcceptedTerms: (accepted: boolean) => void;
  hasCompletedOnboarding: boolean;
  setHasAcceptedNotifications: (accepted: boolean) => void;
  hasAcceptedNotifications: boolean;
  setHasCompletedOnboarding: (completed: boolean) => void;
  hasCompletedLocationStep: boolean;
  setHasCompletedLocationStep: (completed: boolean) => void;
  hasCompletedNotificationStep: boolean;
  setHasCompletedNotificationStep: (completed: boolean) => void;
  hasCompletedSignInStep: boolean;
  setHasCompletedSignInStep: (completed: boolean) => void;
  hasCompletedBiometricsStep: boolean;
  setHasCompletedBiometricsStep: (completed: boolean) => void;
  hasCompletedQuickPinStep: boolean;
  setHasCompletedQuickPinStep: (completed: boolean) => void;
  quickPin: string;
  setQuickPin: (pin: string) => void;
  hasRespondedToTracking: boolean;
  setHasRespondedToTracking: (responded: boolean) => void;
  // Android: the user's answer to the in-app tracking prompt, re-applied as GA consent on every start.
  // null = never answered (or answered before this was stored). iOS reads the ATT status instead.
  trackingConsent: 'granted' | 'denied' | null;
  setTrackingConsent: (consent: 'granted' | 'denied') => void;
  hasLoggedExistingLocationPermission: boolean;
  setHasLoggedExistingLocationPermission: (logged: boolean) => void;
  showInAppReview: boolean;
  setShowInAppReview: (show: boolean) => void;
  hasRequestedAppReview: boolean;
  setHasRequestedAppReview: (requested: boolean) => void;
  appReviewSkipCount: number;
  setAppReviewSkipCount: (count: number) => void;
  cities: City[];
  setCities: (cities: City[]) => void;
  selectedCity: City | null;
  setSelectedCity: (city: City | null) => void;
  resetUserStore: () => void;
};

export const useUserStore = create<UserStore>()(
  persist(
    reactotronZustand(
      (set) => ({
        user: undefined,
        isUserLoading: false,
        setIsUserLoading: (loading) => set({ isUserLoading: loading }),
        selectedLanguage: {
          code: '',
          localized_name: '',
          name: '',
          rtl: false,
        },
        selectedCountry: 'GR',
        setSelectedCountry: (country) => set({ selectedCountry: country }),
        setSelectedLanguage: (lang) => set({ selectedLanguage: lang }),
        setHasSelectedLanguage: (selected) => set({ hasSelectedLanguage: selected }),
        hasSelectedLanguage: false,
        fetchUserStatus: StatusType.IDLE,
        updateUserStatus: StatusType.IDLE,
        setUser: (user) => set({ user }),
        setFetchUserStatus: (status) => set({ fetchUserStatus: status }),
        setUpdateUserStatus: (status) => set({ updateUserStatus: status }),
        isHuaweiDevice: false,
        setIsHuaweiDevice: (isHuawei) => set({ isHuaweiDevice: isHuawei }),
        fontScale: 1,
        setFontScale: (fontScale) => set({ fontScale: fontScale }),
        currentUrl: '',
        setCurrentUrl: (url) => set({ currentUrl: url }),
        hasAcceptedTerms: false,
        setHasAcceptedTerms: (accepted) => set({ hasAcceptedTerms: accepted }),
        hasAcceptedNotifications: false,
        setHasAcceptedNotifications: (accepted) => set({ hasAcceptedNotifications: accepted }),
        hasCompletedOnboarding: false,
        setHasCompletedOnboarding: (completed) => set({ hasCompletedOnboarding: completed }),
        hasCompletedLocationStep: false,
        setHasCompletedLocationStep: (completed) => set({ hasCompletedLocationStep: completed }),
        hasCompletedNotificationStep: false,
        setHasCompletedNotificationStep: (completed) => set({ hasCompletedNotificationStep: completed }),
        hasCompletedSignInStep: false,
        setHasCompletedSignInStep: (completed) => set({ hasCompletedSignInStep: completed }),
        hasCompletedBiometricsStep: false,
        setHasCompletedBiometricsStep: (completed) => set({ hasCompletedBiometricsStep: completed }),
        hasCompletedQuickPinStep: false,
        setHasCompletedQuickPinStep: (completed) => set({ hasCompletedQuickPinStep: completed }),
        quickPin: '',
        setQuickPin: (pin) => set({ quickPin: pin }),
        hasRespondedToTracking: false,
        setHasRespondedToTracking: (responded) => set({ hasRespondedToTracking: responded }),
        trackingConsent: null,
        setTrackingConsent: (consent) => set({ trackingConsent: consent }),
        hasLoggedExistingLocationPermission: false,
        setHasLoggedExistingLocationPermission: (logged) => set({ hasLoggedExistingLocationPermission: logged }),
        showInAppReview: false,
        setShowInAppReview: (show) => set({ showInAppReview: show }),
        hasRequestedAppReview: false,
        setHasRequestedAppReview: (requested) => set({ hasRequestedAppReview: requested }),
        appReviewSkipCount: 0,
        setAppReviewSkipCount: (count) => set({ appReviewSkipCount: count }),
        cities: [],
        setCities: (cities) => set({ cities }),
        selectedCity: null,
        setSelectedCity: (city) => set({ selectedCity: city }),
        resetUserStore: () =>
          set((state) => ({
            ...state,
            user: undefined,
            fetchUserStatus: StatusType,
            updateUserStatus: StatusType,
            currentUrl: '',
          })),
      }),
      'User Store',
    ),
    {
      name: 'user-store',
      storage: createJSONStorage(() => mmkvStorage),
      onRehydrateStorage: (state) => {
        console.log('hydration starts');
        return (state, error) => {
          if (error) {
            console.log('an error happened during hydration', error);
          } else {
            console.log('hydration finished');
          }
        };
      },
      partialize: ({
        user,
        selectedLanguage,
        selectedCountry,
        hasCompletedOnboarding,
        hasAcceptedTerms,
        hasSelectedLanguage,
        hasCompletedLocationStep,
        hasCompletedNotificationStep,
        hasCompletedSignInStep,
        hasCompletedBiometricsStep,
        hasCompletedQuickPinStep,
        hasAcceptedNotifications,
        quickPin,
        hasRespondedToTracking,
        trackingConsent,
        hasLoggedExistingLocationPermission,
        hasRequestedAppReview,
        appReviewSkipCount,
        currentUrl,
      }) => ({
        user,
        selectedLanguage,
        selectedCountry,
        hasCompletedOnboarding,
        hasAcceptedTerms,
        hasSelectedLanguage,
        hasCompletedLocationStep,
        hasCompletedNotificationStep,
        hasCompletedSignInStep,
        hasCompletedBiometricsStep,
        hasCompletedQuickPinStep,
        hasAcceptedNotifications,
        quickPin,
        hasRespondedToTracking,
        trackingConsent,
        hasLoggedExistingLocationPermission,
        hasRequestedAppReview,
        appReviewSkipCount,
        currentUrl,
      }),
    },
  ),
);

// Trigger rehydration on module load (handles Android hot reload)
if (useUserStore.persist?.rehydrate) {
  useUserStore.persist.rehydrate();
}
