import axios, { AxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import NativeHttpClient from './NativeHttpClient';
import { useAuthStore } from '@store';
import { waitForRefresh, isCurrentlyRefreshing, setRefreshing, setRefreshPromise } from './tokenRefreshManager';

// Helper to log native HTTP calls to Reactotron
const logNativeRequest = (method: string, url: string, data?: any) => {
  if (__DEV__ && console.tron) {
    console.tron.log(`📤 Native HTTP Request: ${method} ${url}`);
    if (data) {
      console.tron.display({
        name: `Native Request Body: ${method} ${url}`,
        value: data,
        preview: JSON.stringify(data).substring(0, 50),
      });
    }
  }
};

const logNativeResponse = (method: string, url: string, response: any) => {
  if (__DEV__ && console.tron) {
    console.tron.log(`✅ Native HTTP Response: ${method} ${url}`);
    if (response?.data) {
      console.tron.display({
        name: `Native Response: ${method} ${url}`,
        value: response.data,
        preview: JSON.stringify(response.data).substring(0, 50),
      });
    }
  }
};

const logNativeError = (method: string, url: string, error: any) => {
  if (__DEV__ && console.tron) {
    console.tron.error(`❌ Native HTTP Error: ${method} ${url} - ${error?.status || 'Network Error'}`);
    if (error?.data) {
      console.tron.display({
        name: `Native Error Response: ${method} ${url}`,
        value: error.data,
        preview: JSON.stringify(error.data).substring(0, 50),
      });
    }
  }
};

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
  const bufferTime = 1 * 60 * 1000; // 1 minute buffer (reduced from 5 to prevent excessive refreshes)

  return expiration - now < bufferTime;
};

const handleTokenRefresh = async (url: string, config?: AxiosRequestConfig) => {
  const { tokens, refresh } = useAuthStore.getState();

  // Skip auth URLs
  if (url?.includes('/token-signin') || url?.includes('/oauth/')) {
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
          .then(async () => {
            // Re-establish the www.more.com session cookie with the new tokens.
            // Session-based endpoints return HTML when the cookie expires, so we
            // refresh it in sync with the bearer token before unblocking the queue.
            try {
              const { getUserCookie } = await import('./auth');
              const newTokens = useAuthStore.getState().tokens;
              if (newTokens?.accessToken) {
                const cookie = await getUserCookie({
                  AccessToken: newTokens.accessToken,
                  IdToken: newTokens.idToken,
                  RefreshToken: newTokens.refreshToken,
                });
                useAuthStore.getState().setAuthCookie(cookie);
              }
            } catch {
              // Non-fatal — session endpoints will be retried on next refresh
            }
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
      await useAuthStore.getState().completeLogout();
      throw refreshError;
    }
  }

  throw error;
};

export const httpClient = {
  get: async <T = any>(url: string, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    // Initialize config and headers if they don't exist
    const requestConfig = config || {};
    if (!requestConfig.headers) {
      requestConfig.headers = {};
    }

    await handleTokenRefresh(url, requestConfig);

    // Add authorization token if available and not skipped
    const { tokens } = useAuthStore.getState();
    if (tokens?.accessToken && !url?.includes('/token-signin') && !url?.includes('/oauth/')) {
      requestConfig.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }

    if (isAndroid) {
      try {
        logNativeRequest('GET', url);
        const response = await NativeHttpClient.get<T>(url, {
          headers: requestConfig.headers as Record<string, string>,
          params: requestConfig.params as Record<string, any>,
        });
        logNativeResponse('GET', url, response);
        return response;
      } catch (error: any) {
        logNativeError('GET', url, error);
        // Try to handle 401 and retry with native client
        return handle401Error(error, () =>
          NativeHttpClient.get<T>(url, {
            headers: requestConfig.headers as Record<string, string>,
            params: requestConfig.params as Record<string, any>,
          })
        ).catch((nativeError) => {
          return axios.get<T>(url, requestConfig);
        });
      }
    }
    return axios.get<T>(url, requestConfig);
  },

  post: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig & { skipAuth?: boolean }): Promise<{ data: T }> => {
    // Initialize config and headers if they don't exist
    const requestConfig = config || {};
    if (!requestConfig.headers) {
      requestConfig.headers = {};
    }

    if (!requestConfig.skipAuth) {
      await handleTokenRefresh(url, requestConfig);

      // Add authorization token if available and not skipped
      const { tokens } = useAuthStore.getState();
      if (tokens?.accessToken && !url?.includes('/token-signin') && !url?.includes('/oauth/')) {
        requestConfig.headers.Authorization = `Bearer ${tokens.accessToken}`;
      }
    } else {
      (requestConfig as any).skipAuthInterceptor = true;
      // Still wait for any ongoing token refresh to complete — other concurrent
      // requests may be re-establishing the session cookie during that refresh,
      // and firing before it finishes causes HTML responses.
      await waitForRefresh();
    }

    if (isAndroid) {
      try {
        logNativeRequest('POST', url, data);
        const response = await NativeHttpClient.post<T>(url, data, {
          headers: requestConfig.headers as Record<string, string>,
        });
        logNativeResponse('POST', url, response);
        return response;
      } catch (error: any) {
        logNativeError('POST', url, error);
        return handle401Error(error, () =>
          NativeHttpClient.post<T>(url, data, {
            headers: requestConfig.headers as Record<string, string>,
          })
        ).catch((nativeError) => {
          return axios.post<T>(url, data, requestConfig);
        });
      }
    }
    return axios.post<T>(url, data, requestConfig);
  },

  put: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    // Initialize config and headers if they don't exist
    const requestConfig = config || {};
    if (!requestConfig.headers) {
      requestConfig.headers = {};
    }

    await handleTokenRefresh(url, requestConfig);

    // Add authorization token if available and not skipped
    const { tokens } = useAuthStore.getState();
    if (tokens?.accessToken && !url?.includes('/token-signin') && !url?.includes('/oauth/')) {
      requestConfig.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }

    if (isAndroid) {
      try {
        logNativeRequest('PUT', url, data);
        const response = await NativeHttpClient.put<T>(url, data, {
          headers: requestConfig.headers as Record<string, string>,
        });
        logNativeResponse('PUT', url, response);
        return response;
      } catch (error: any) {
        logNativeError('PUT', url, error);
        return handle401Error(error, () =>
          NativeHttpClient.put<T>(url, data, {
            headers: requestConfig.headers as Record<string, string>,
          })
        ).catch((nativeError) => {
          console.log('Native HTTP failed, falling back to axios:', nativeError);
          return axios.put<T>(url, data, requestConfig);
        });
      }
    }
    return axios.put<T>(url, data, requestConfig);
  },

  delete: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    // Initialize config and headers if they don't exist
    const requestConfig = config || {};
    if (!requestConfig.headers) {
      requestConfig.headers = {};
    }
    if (data !== undefined) {
      requestConfig.data = data;
    }

    await handleTokenRefresh(url, requestConfig);

    // Add authorization token if available and not skipped
    const { tokens } = useAuthStore.getState();
    if (tokens?.accessToken && !url?.includes('/token-signin') && !url?.includes('/oauth/')) {
      requestConfig.headers.Authorization = `Bearer ${tokens.accessToken}`;
    }

    if (isAndroid) {
      try {
        logNativeRequest('DELETE', url, data);
        const response = await NativeHttpClient.delete<T>(url, data, {
          headers: requestConfig.headers as Record<string, string>,
        });
        logNativeResponse('DELETE', url, response);
        return response;
      } catch (error: any) {
        logNativeError('DELETE', url, error);
        return handle401Error(error, () =>
          NativeHttpClient.delete<T>(url, data, {
            headers: requestConfig.headers as Record<string, string>,
          })
        ).catch((nativeError) => {
          console.log('Native HTTP failed, falling back to axios:', nativeError);
          return axios.delete<T>(url, requestConfig);
        });
      }
    }
    return axios.delete<T>(url, requestConfig);
  },
};

export default httpClient;
