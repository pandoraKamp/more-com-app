import { NativeModules, Platform } from 'react-native';

const { HttpModule } = NativeModules;

interface HttpResponse {
  status: number;
  data: string;
  headers: Record<string, string>;
}

/**
 * Checks if the HTTP status code indicates an error and throws if so
 */
function throwIfErrorStatus(response: HttpResponse): void {
  if (response.status < 200 || response.status >= 300) {
    const error: any = new Error(`HTTP ${response.status} error`);
    error.status = response.status;
    error.response = {
      status: response.status,
      data: response.data,
      headers: response.headers,
    };
    throw error;
  }
}

export class NativeHttpClient {
  static async request(
    method: string,
    url: string,
    headers?: Record<string, string>,
    body?: any,
  ): Promise<HttpResponse> {
    if (Platform.OS !== 'android' || !HttpModule) {
      throw new Error('NativeHttpClient is only available on Android');
    }

    const bodyString = body ? JSON.stringify(body) : null;

    try {
      const response = await HttpModule.request(method, url, headers || {}, bodyString);
      return response;
    } catch (error) {
      console.error('NativeHttpClient error:', error);
      throw error;
    }
  }

  static async get<T = any>(
    url: string,
    config?: { headers?: Record<string, string>; params?: Record<string, any> },
  ): Promise<{ data: T }> {
    // Add query parameters to URL
    let finalUrl = url;
    if (config?.params) {
      const params = new URLSearchParams();
      Object.entries(config.params).forEach(([key, value]) => {
        params.append(key, String(value));
      });
      finalUrl = `${url}?${params.toString()}`;
    }

    const response = await this.request('GET', finalUrl, config?.headers);
    throwIfErrorStatus(response);

    try {
      const data = JSON.parse(response.data) as T;
      return { data };
    } catch (e) {
      // If response is not JSON, return as is
      return { data: response.data as any };
    }
  }

  static async post<T = any>(
    url: string,
    body?: any,
    config?: { headers?: Record<string, string> },
  ): Promise<{ data: T }> {
    const headers = {
      'Content-Type': 'application/json',
      ...config?.headers,
    };

    const response = await this.request('POST', url, headers, body);
    throwIfErrorStatus(response);

    try {
      const data = JSON.parse(response.data) as T;
      return { data };
    } catch (e) {
      return { data: response.data as any };
    }
  }

  static async put<T = any>(
    url: string,
    body?: any,
    config?: { headers?: Record<string, string> },
  ): Promise<{ data: T }> {
    const headers = {
      'Content-Type': 'application/json',
      ...config?.headers,
    };

    const response = await this.request('PUT', url, headers, body);
    throwIfErrorStatus(response);

    try {
      const data = JSON.parse(response.data) as T;
      return { data };
    } catch (e) {
      return { data: response.data as any };
    }
  }

  static async delete<T = any>(url: string, body?: any, config?: { headers?: Record<string, string> }): Promise<{ data: T }> {
    const headers = {
      'Content-Type': 'application/json',
      ...config?.headers,
    };
    const response = await this.request('DELETE', url, headers, body);
    throwIfErrorStatus(response);

    try {
      const data = JSON.parse(response.data) as T;
      return { data };
    } catch (e) {
      return { data: response.data as any };
    }
  }
}

export default NativeHttpClient;
