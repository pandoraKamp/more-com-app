import axios, { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@store';
import { waitForRefresh, isCurrentlyRefreshing, setRefreshing, setRefreshPromise } from './tokenRefreshManager';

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

// Request interceptor to check token expiration before request
export const setupRequestInterceptor = () => {
  axios.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      // Skip if this instance has the skipAuthInterceptor flag
      if ((config as any).skipAuthInterceptor) {
        return config;
      }

      const { tokens, refresh } = useAuthStore.getState();

      // Skip auth URLs and cookie-based APIs (like /_api/follow)
      if (
        config.url?.includes('/token-signin') ||
        config.url?.includes('/oauth/') ||
        config.url?.includes('/_api/follow') ||
        config.baseURL?.includes('www.more.com')
      ) {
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

            // Get the new token
            const newTokens = useAuthStore.getState().tokens;
            if (newTokens && config.headers) {
              config.headers.Authorization = `Bearer ${newTokens.accessToken}`;
            }
          } catch (error) {
            throw error;
          }
        } else {
          // Wait for the refresh to complete
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then(() => {
              const newTokens = useAuthStore.getState().tokens;
              if (newTokens && config.headers) {
                config.headers.Authorization = `Bearer ${newTokens.accessToken}`;
              }
              return config;
            })
            .catch((err) => {
              return Promise.reject(err);
            });
        }
      }

      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );
};

const isHtmlLoginPage = (response: any): boolean => {
  const contentType = (response?.headers?.['content-type'] || '') as string;
  if (contentType.includes('text/html')) return true;
  const data = response?.data;
  return typeof data === 'string' && (data as string).trimStart().startsWith('<!DOCTYPE');
};

// Response interceptor to handle 401 errors and HTML login page redirects
export const setupResponseInterceptor = () => {
  axios.interceptors.response.use(
    async (response) => {
      // The backend returns 200 with an HTML login page when the session expires
      // instead of a proper 401. Detect this and treat it as an auth failure.
      if (isHtmlLoginPage(response) && !(response.config as any)._retry) {
        const originalRequest = response.config as AxiosRequestConfig & { _retry?: boolean };
        originalRequest._retry = true;

        const url = originalRequest.url ?? '';
        const isCookieBasedEndpoint = url.includes('www.more.com') && url.includes('/_api/');

        if (isCookieBasedEndpoint) {
          // Session cookie expired — re-establish via token-signin then retry.
          // Do NOT refresh the bearer token; the session is independent of it.
          try {
            await waitForRefresh();
            const { tokens, setAuthCookie } = useAuthStore.getState();
            if (tokens?.accessToken) {
              const { getUserCookie } = await import('./auth');
              const cookie = await getUserCookie({
                AccessToken: tokens.accessToken,
                IdToken: tokens.idToken,
                RefreshToken: tokens.refreshToken,
              });
              setAuthCookie(cookie);
            }
          } catch {
            // token-signin failed — let the retry go through anyway
          }
          return axios(originalRequest);
        }

        if (isCurrentlyRefreshing()) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          }).then(() => {
            const newTokens = useAuthStore.getState().tokens;
            if (newTokens && originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
            }
            return axios(originalRequest);
          });
        }

        setRefreshing(true);
        try {
          const { refresh, tokens } = useAuthStore.getState();
          if (!tokens?.refreshToken) throw new Error('No refresh token available');

          const refreshOperation = refresh()
            .then(() => processQueue())
            .catch((err) => { processQueue(err); throw err; })
            .finally(() => setRefreshing(false));

          setRefreshPromise(refreshOperation);
          await refreshOperation;

          const newTokens = useAuthStore.getState().tokens;
          if (newTokens && originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
          }
          return axios(originalRequest);
        } catch (refreshError) {
          await useAuthStore.getState().completeLogout();
          return Promise.reject(refreshError);
        }
      }
      return response;
    },
    async (error: AxiosError) => {
      const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

      // Handle 401 Unauthorized errors
      if (error.response?.status === 401 && originalRequest && !originalRequest._retry) {
        if (isCurrentlyRefreshing()) {
          return new Promise((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          })
            .then(() => {
              return axios(originalRequest);
            })
            .catch((err) => {
              return Promise.reject(err);
            });
        }

        originalRequest._retry = true;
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

          // Retry the original request with new token
          const newTokens = useAuthStore.getState().tokens;
          if (newTokens && originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${newTokens.accessToken}`;
          }

          return axios(originalRequest);
        } catch (refreshError) {
          await useAuthStore.getState().completeLogout();
          return Promise.reject(refreshError);
        }
      }

      return Promise.reject(error);
    }
  );
};

// Initialize both interceptors
export const setupAuthInterceptors = () => {
  setupRequestInterceptor();
  setupResponseInterceptor();
};
