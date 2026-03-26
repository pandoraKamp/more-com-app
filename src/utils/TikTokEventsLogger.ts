/**
 * Helper utility for logging TikTok Business events
 * Provides a consistent interface for event tracking throughout the app
 *
 * Uses react-native-tiktok-business for native SDK integration
 */

import { Platform } from 'react-native';

// Lazy-loaded TikTok Business SDK to prevent early module initialization
let _TikTokBusiness: any = null;
let _isInitialized = false;

const getTikTokBusiness = async () => {
  if (!_TikTokBusiness) {
    try {
      const TikTokModule = await import('react-native-tiktok-business');
      _TikTokBusiness = TikTokModule.default;
    } catch (error) {
      if (__DEV__) {
        console.warn('🟡 [TikTok SDK] Failed to load TikTok Business SDK:', error);
      }
      return null;
    }
  }
  return _TikTokBusiness;
};

export interface TikTokPurchaseData {
  orderId: string;
  value: number;
  currency: string;
  quantity: number;
  contents?: Array<{
    content_id: string;
    content_type: string;
    quantity: number;
    price: number;
  }>;
}

export const TikTokEvents = {
  /**
   * Initialize the TikTok Business SDK
   * Call this once at app startup (typically in App.tsx or after user consent)
   *
   * @param appId - Your app bundle ID (iOS) or package name (Android)
   * @param tiktokAppId - Your TikTok App ID from TikTok Business Center
   * @param debug - Enable debug mode for development
   */
  initialize: async (appId: string, tiktokAppId: string, debug: boolean = __DEV__): Promise<boolean> => {
    try {
      const TikTokBusiness = await getTikTokBusiness();
      if (!TikTokBusiness) {
        return false;
      }

      // Initialize the SDK
      await TikTokBusiness.initializeSdk(appId, tiktokAppId, '', debug);
      _isInitialized = true;

      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] Initialized successfully with appId: ${tiktokAppId}`);
      }
      return true;
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [TikTok SDK] Initialization error:', error);
      }
      return false;
    }
  },

  /**
   * Check if SDK is initialized
   */
  isInitialized: () => _isInitialized,

  /**
   * Request tracking authorization (iOS only)
   * Should be called after ATT prompt
   */
  requestTrackingAuthorization: async (): Promise<string | null> => {
    if (Platform.OS !== 'ios') {
      return null;
    }

    try {
      const TikTokBusiness = await getTikTokBusiness();
      if (!TikTokBusiness) {
        return null;
      }

      const status = await TikTokBusiness.requestTrackingAuthorization();
      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] Tracking authorization status: ${status}`);
      }
      return status;
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [TikTok SDK] Error requesting tracking authorization:', error);
      }
      return null;
    }
  },

  /**
   * Identify a user for attribution
   */
  identify: async (
    externalId?: string,
    username?: string,
    phone?: string,
    email?: string
  ): Promise<void> => {
    try {
      const TikTokBusiness = await getTikTokBusiness();
      if (!TikTokBusiness) {
        return;
      }

      TikTokBusiness.identify(externalId || '', username || '', phone || '', email || '');
      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] User identified: ${externalId || 'anonymous'}`);
      }
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [TikTok SDK] Error identifying user:', error);
      }
    }
  },

  /**
   * Clear user identification
   */
  logout: async (): Promise<void> => {
    try {
      const TikTokBusiness = await getTikTokBusiness();
      if (!TikTokBusiness) {
        return;
      }

      TikTokBusiness.logout();
      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] User logged out`);
      }
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [TikTok SDK] Error logging out:', error);
      }
    }
  },

  /**
   * Track a custom event
   */
  trackEvent: async (
    eventName: string,
    eventId?: string,
    properties?: Array<{ key: string; value: string }>
  ): Promise<void> => {
    try {
      const TikTokBusiness = await getTikTokBusiness();
      if (!TikTokBusiness) {
        if (__DEV__) {
          console.log(`🟡 [TikTok SDK] SDK not available, would track: ${eventName}`);
        }
        return;
      }

      if (properties && eventId) {
        TikTokBusiness.trackEvent(eventName, eventId, properties);
      } else if (eventId) {
        TikTokBusiness.trackEvent(eventName, eventId);
      } else {
        TikTokBusiness.trackEvent(eventName);
      }

      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] Event tracked: ${eventName}`, { eventId, properties });
      }
    } catch (error) {
      if (__DEV__) {
        console.error(`🔴 [TikTok SDK] Error tracking event ${eventName}:`, error);
      }
    }
  },

  /**
   * Track a purchase/complete payment event
   * This is the main conversion event for TikTok Ads
   */
  trackPurchase: async (data: TikTokPurchaseData): Promise<void> => {
    try {
      const TikTokBusiness = await getTikTokBusiness();
      if (!TikTokBusiness) {
        if (__DEV__) {
          console.log(`🟡 [TikTok SDK] SDK not available, would track purchase:`, data);
        }
        return;
      }

      const properties = [
        { key: 'value', value: data.value.toString() },
        { key: 'currency', value: data.currency },
        { key: 'quantity', value: data.quantity.toString() },
        { key: 'content_id', value: data.orderId },
        { key: 'content_type', value: 'product' },
      ];

      // Add contents if provided
      if (data.contents && data.contents.length > 0) {
        properties.push({
          key: 'contents',
          value: JSON.stringify(data.contents),
        });
      }

      TikTokBusiness.trackEvent('CompletePayment', data.orderId, properties);

      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] Purchase tracked:`, {
          orderId: data.orderId,
          value: data.value,
          currency: data.currency,
          quantity: data.quantity,
        });
      }
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [TikTok SDK] Error tracking purchase:', error);
      }
    }
  },

  /**
   * Track view content event
   */
  viewContent: async (contentId: string, contentType: string, contentName?: string): Promise<void> => {
    await TikTokEvents.trackEvent('ViewContent', contentId, [
      { key: 'content_id', value: contentId },
      { key: 'content_type', value: contentType },
      ...(contentName ? [{ key: 'content_name', value: contentName }] : []),
    ]);
  },

  /**
   * Track add to cart event
   */
  addToCart: async (
    contentId: string,
    contentType: string,
    price: number,
    currency: string,
    quantity: number = 1
  ): Promise<void> => {
    await TikTokEvents.trackEvent('AddToCart', contentId, [
      { key: 'content_id', value: contentId },
      { key: 'content_type', value: contentType },
      { key: 'price', value: price.toString() },
      { key: 'currency', value: currency },
      { key: 'quantity', value: quantity.toString() },
    ]);
  },

  /**
   * Track initiate checkout event
   */
  initiateCheckout: async (
    value: number,
    currency: string,
    quantity: number
  ): Promise<void> => {
    await TikTokEvents.trackEvent('InitiateCheckout', undefined, [
      { key: 'value', value: value.toString() },
      { key: 'currency', value: currency },
      { key: 'quantity', value: quantity.toString() },
    ]);
  },

  /**
   * Track search event
   */
  search: async (query: string): Promise<void> => {
    await TikTokEvents.trackEvent('Search', undefined, [{ key: 'query', value: query }]);
  },

  /**
   * Track registration/signup event
   */
  completeRegistration: async (method?: string): Promise<void> => {
    await TikTokEvents.trackEvent('CompleteRegistration', undefined, [
      { key: 'registration_method', value: method || 'unknown' },
    ]);
  },

  /**
   * Flush pending events immediately (iOS only)
   */
  flush: async (): Promise<void> => {
    if (Platform.OS !== 'ios') {
      return;
    }

    try {
      const TikTokBusiness = await getTikTokBusiness();
      if (!TikTokBusiness) {
        return;
      }

      TikTokBusiness.flush();
      if (__DEV__) {
        console.log(`🔵 [TikTok SDK] Events flushed`);
      }
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [TikTok SDK] Error flushing events:', error);
      }
    }
  },
};

export default TikTokEvents;
