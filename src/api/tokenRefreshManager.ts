/**
 * Centralized token refresh state manager
 * Prevents race conditions when multiple parts of the app try to refresh simultaneously
 */

let isRefreshing = false;
let refreshPromise: Promise<void> | null = null;

export const setRefreshing = (value: boolean) => {
  isRefreshing = value;
  if (!value) {
    refreshPromise = null;
  }
};

export const isCurrentlyRefreshing = () => isRefreshing;

export const setRefreshPromise = (promise: Promise<void>) => {
  refreshPromise = promise;
};

export const getRefreshPromise = () => refreshPromise;

export const waitForRefresh = async () => {
  if (refreshPromise) {
    await refreshPromise;
  }
};
