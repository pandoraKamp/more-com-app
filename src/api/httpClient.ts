import axios, { AxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import NativeHttpClient from './NativeHttpClient';
import { useAuthStore } from '@store';
import { waitForRefresh, isCurrentlyRefreshing, setRefreshing, setRefreshPromise } from './tokenRefreshManager';

/**
 * HTTP client that uses native OkHttp on Android (for HMS compatibility) and axios on iOS
 * Falls back to axios if native module is not available
 */
const isAndroid = Platform.OS === 'android';

let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: any = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve();
    }
  });
  failedQueue = [];
};

const isTokenExpired = (expirationDate?: string): boolean => {
  if (!expirationDate) return true;

  const expiration = new Date(expirationDate).getTime();
  const now = Date.now();
  const bufferTime = 5 * 60 * 1000; // 5 minutes buffer

  return expiration - now < bufferTime;
};

const handleTokenRefresh = async (config?: AxiosRequestConfig) => {
  const { tokens, refresh } = useAuthStore.getState();

  // Skip auth URLs
  if (config?.url?.includes('/token-signin') || config?.url?.includes('/oauth/')) {
    return config;
  }

  // Wait for any ongoing refresh (from App.tsx lifecycle events)
  await waitForRefresh();

  // Check if token is expired or about to expire
  if (tokens && isTokenExpired(tokens.accessTokenExpirationDate)) {
    if (!isCurrentlyRefreshing()) {
      setRefreshing(true);

      try {
        const refreshOperation = refresh()
          .then(() => {
            processQueue();
          })
          .catch((error) => {
            processQueue(error);
            throw error;
          })
          .finally(() => {
            setRefreshing(false);
          });

        setRefreshPromise(refreshOperation);
        await refreshOperation;

        // Get the new token and update headers
        const newTokens = useAuthStore.getState().tokens;
        if (newTokens && config?.headers) {
          config.headers.Authorization = `Bearer ${newTokens.accessToken}`;
        }
      } catch (error) {
        throw error;
      }
    } else {
      // Wait for the refresh to complete
      await new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      });

      const newTokens = useAuthStore.getState().tokens;
      if (newTokens && config?.headers) {
        config.headers.Authorization = `Bearer ${newTokens.accessToken}`;
      }
    }
  }

  return config;
};

const handle401Error = async <T = any>(
  error: any,
  retryFn: () => Promise<{ data: T }>
): Promise<{ data: T }> => {
  if (error?.status === 401 || error?.response?.status === 401) {
    if (isCurrentlyRefreshing()) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then(() => retryFn());
    }

    setRefreshing(true);

    try {
      const { refresh, tokens } = useAuthStore.getState();

      if (!tokens?.refreshToken) {
        throw new Error('No refresh token available');
      }

      const refreshOperation = refresh()
        .then(() => {
          processQueue();
        })
        .catch((error) => {
          processQueue(error);
          throw error;
        })
        .finally(() => {
          setRefreshing(false);
        });

      setRefreshPromise(refreshOperation);
      await refreshOperation;

      // Retry the original request
      return retryFn();
    } catch (refreshError) {
      // If refresh fails, logout the user
      const { logout } = useAuthStore.getState();
      await logout();

      throw refreshError;
    }
  }

  throw error;
};

export const httpClient = {
  get: async <T = any>(url: string, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    await handleTokenRefresh(config);

    if (isAndroid) {
      try {
        return await NativeHttpClient.get<T>(url, {
          headers: config?.headers as Record<string, string>,
          params: config?.params as Record<string, any>,
        });
      } catch (error: any) {
        // Try to handle 401 and retry with native client
        return handle401Error(error, () =>
          NativeHttpClient.get<T>(url, {
            headers: config?.headers as Record<string, string>,
            params: config?.params as Record<string, any>,
          })
        ).catch((nativeError) => {
          console.log('Native HTTP failed, falling back to axios:', nativeError);
          return axios.get<T>(url, config);
        });
      }
    }
    return axios.get<T>(url, config);
  },

  post: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    await handleTokenRefresh(config);

    if (isAndroid) {
      try {
        return await NativeHttpClient.post<T>(url, data, {
          headers: config?.headers as Record<string, string>,
        });
      } catch (error: any) {
        return handle401Error(error, () =>
          NativeHttpClient.post<T>(url, data, {
            headers: config?.headers as Record<string, string>,
          })
        ).catch((nativeError) => {
          console.log('Native HTTP failed, falling back to axios:', nativeError);
          return axios.post<T>(url, data, config);
        });
      }
    }
    return axios.post<T>(url, data, config);
  },

  put: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    await handleTokenRefresh(config);

    if (isAndroid) {
      try {
        return await NativeHttpClient.put<T>(url, data, {
          headers: config?.headers as Record<string, string>,
        });
      } catch (error: any) {
        return handle401Error(error, () =>
          NativeHttpClient.put<T>(url, data, {
            headers: config?.headers as Record<string, string>,
          })
        ).catch((nativeError) => {
          console.log('Native HTTP failed, falling back to axios:', nativeError);
          return axios.put<T>(url, data, config);
        });
      }
    }
    return axios.put<T>(url, data, config);
  },

  delete: async <T = any>(url: string, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    await handleTokenRefresh(config);

    if (isAndroid) {
      try {
        return await NativeHttpClient.delete<T>(url, {
          headers: config?.headers as Record<string, string>,
        });
      } catch (error: any) {
        return handle401Error(error, () =>
          NativeHttpClient.delete<T>(url, {
            headers: config?.headers as Record<string, string>,
          })
        ).catch((nativeError) => {
          console.log('Native HTTP failed, falling back to axios:', nativeError);
          return axios.delete<T>(url, config);
        });
      }
    }
    return axios.delete<T>(url, config);
  },
};

export default httpClient;
