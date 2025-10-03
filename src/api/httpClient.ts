import axios, { AxiosRequestConfig } from 'axios';
import { Platform } from 'react-native';
import NativeHttpClient from './NativeHttpClient';

/**
 * HTTP client that uses native OkHttp on Android (for HMS compatibility) and axios on iOS
 * Falls back to axios if native module is not available
 */
const isAndroid = Platform.OS === 'android';

export const httpClient = {
  get: async <T = any>(url: string, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    if (isAndroid) {
      try {
        return await NativeHttpClient.get<T>(url, {
          headers: config?.headers as Record<string, string>,
          params: config?.params as Record<string, any>,
        });
      } catch (error) {
        console.log('Native HTTP failed, falling back to axios:', error);
        return axios.get<T>(url, config);
      }
    }
    return axios.get<T>(url, config);
  },

  post: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    if (isAndroid) {
      try {
        return await NativeHttpClient.post<T>(url, data, {
          headers: config?.headers as Record<string, string>,
        });
      } catch (error) {
        console.log('Native HTTP failed, falling back to axios:', error);
        return axios.post<T>(url, data, config);
      }
    }
    return axios.post<T>(url, data, config);
  },

  put: async <T = any>(url: string, data?: any, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    if (isAndroid) {
      try {
        return await NativeHttpClient.put<T>(url, data, {
          headers: config?.headers as Record<string, string>,
        });
      } catch (error) {
        console.log('Native HTTP failed, falling back to axios:', error);
        return axios.put<T>(url, data, config);
      }
    }
    return axios.put<T>(url, data, config);
  },

  delete: async <T = any>(url: string, config?: AxiosRequestConfig): Promise<{ data: T }> => {
    if (isAndroid) {
      try {
        return await NativeHttpClient.delete<T>(url, {
          headers: config?.headers as Record<string, string>,
        });
      } catch (error) {
        console.log('Native HTTP failed, falling back to axios:', error);
        return axios.delete<T>(url, config);
      }
    }
    return axios.delete<T>(url, config);
  },
};

export default httpClient;
