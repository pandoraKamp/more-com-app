import { MMKV } from 'react-native-mmkv';

// Storage for tracking last data refresh
const appStorage = new MMKV({
  id: 'app-storage',
});

const LAST_REFRESH_KEY = 'last_data_refresh_timestamp';
const REFRESH_INTERVAL = 24 * 60 * 60 * 1000;

// Helper function to check if token is expired or about to expire
export const isTokenExpired = (expirationDate?: string): boolean => {
  if (!expirationDate) return true;
  const expiration = new Date(expirationDate).getTime();
  const now = Date.now();
  const bufferTime = 5 * 60 * 1000; // 5 minutes buffer
  return expiration - now < bufferTime;
};

// Helper function to check if it's time for daily refresh
export const shouldRefreshData = (): boolean => {
  const lastRefresh = appStorage.getNumber(LAST_REFRESH_KEY);
  if (!lastRefresh) return true; // Never refreshed before

  const now = Date.now();
  const timeSinceLastRefresh = now - lastRefresh;
  return timeSinceLastRefresh >= REFRESH_INTERVAL;
};

// Helper function to mark data as refreshed
export const markDataRefreshed = (): void => {
  appStorage.set(LAST_REFRESH_KEY, Date.now());
};
