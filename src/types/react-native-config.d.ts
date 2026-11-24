declare module 'react-native-config' {
  export interface NativeConfig {
    CLARITY_APP_ID: any;
    AUTH_ISSUER: string;
    AUTH_CLIENT_ID: string;
    AUTH_REDIRECT_URL: string;
    AUTH_SCOPES: string;
    TX_TOKEN: string;
    MINI_SITE_URL: string;
    BASE_URL_LOGIN: string;
    BASE_URL_HOME: string;
    BASE_URL_HOME_API: string;
    CDN_BASE_URL: string;
    AUTH_COOKIE: string;
    AUTH_TOKEN: string;
    COOKIE_DOMAIN: string;
    /** Queue-it waiting room API (same service as the PAO BC app), without a trailing slash. */
    QUEUE_API_URL: string;
    /** X-Client-Id sent to the queue API; omitted when empty. */
    QUEUE_API_CLIENT_ID?: string;
  }

  export const Config: NativeConfig;
  export default Config;
}
