/**
 * Helper utility for logging Meta/Facebook events
 * Provides a consistent interface for event tracking throughout the app
 *
 * ANDROID: react-native-fbsdk-next is disabled on Android (see react-native.config.js)
 *          Methods are no-ops on Android to prevent TurboModule timing issues
 *          Event logging is done natively in MainApplication.kt
 *
 * iOS: Uses lazy loading to avoid early TurboModule initialization
 */

import { Platform } from 'react-native';

// Lazy-loaded AppEventsLogger to prevent early module initialization (iOS only)
let _AppEventsLogger: any = null;
const getAppEventsLogger = async () => {
  // On Android, react-native-fbsdk-next is disabled, so return null
  if (Platform.OS === 'android') {
    return null;
  }

  if (!_AppEventsLogger) {
    const { AppEventsLogger } = await import('react-native-fbsdk-next');
    _AppEventsLogger = AppEventsLogger;
  }
  return _AppEventsLogger;
};

export const MetaEvents = {
  /**
   * Log a custom event
   */
  logEvent: async (eventName: string, parameters?: Record<string, any>) => {
    try {
      const AppEventsLogger = await getAppEventsLogger();
      if (!AppEventsLogger) {
        // Android: JS bridge disabled, event logging handled natively
        if (__DEV__) {
          console.log(`🔵 [Meta SDK] Android: Event would be logged natively: ${eventName}`, parameters || '');
        }
        return;
      }

      if (parameters) {
        AppEventsLogger.logEvent(eventName, parameters);
      } else {
        AppEventsLogger.logEvent(eventName);
      }
      if (__DEV__) {
        console.log(`🔵 [Meta SDK] Event logged: ${eventName}`, parameters || '');
      }
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [Meta SDK] Error logging event:', eventName, error);
      }
    }
  },

  /**
   * Log a purchase event
   */
  logPurchase: async (amount: number, currency: string = 'EUR', parameters?: Record<string, any>) => {
    try {
      const AppEventsLogger = await getAppEventsLogger();
      if (!AppEventsLogger) {
        // Android: JS bridge disabled, event logging handled natively
        if (__DEV__) {
          console.log(`🔵 [Meta SDK] Android: Purchase would be logged natively: ${amount} ${currency}`, parameters || '');
        }
        return;
      }

      AppEventsLogger.logPurchase(amount, currency, parameters);
      if (__DEV__) {
        console.log(`🔵 [Meta SDK] Purchase logged: ${amount} ${currency}`, parameters || '');
      }
    } catch (error) {
      if (__DEV__) {
        console.error('🔴 [Meta SDK] Error logging purchase:', error);
      }
    }
  },

  /**
   * Standard event: Add to Cart
   */
  addToCart: async (contentId: string, contentType: string, price: number, currency: string = 'EUR') => {
    await MetaEvents.logEvent('fb_mobile_add_to_cart', {
      fb_content_id: contentId,
      fb_content_type: contentType,
      fb_currency: currency,
      fb_price: price,
    });
  },

  /**
   * Standard event: View Content
   */
  viewContent: async (contentId: string, contentType: string) => {
    await MetaEvents.logEvent('fb_mobile_content_view', {
      fb_content_id: contentId,
      fb_content_type: contentType,
    });
  },

  /**
   * Standard event: Search
   */
  search: async (searchString: string) => {
    await MetaEvents.logEvent('fb_mobile_search', {
      fb_search_string: searchString,
    });
  },

  /**
   * Standard event: Complete Registration
   */
  completeRegistration: async (registrationMethod?: string) => {
    await MetaEvents.logEvent('fb_mobile_complete_registration', {
      fb_registration_method: registrationMethod || 'unknown',
    });
  },

  /**
   * Standard event: Initiated Checkout
   */
  initiateCheckout: async (numItems: number, totalPrice: number, currency: string = 'EUR') => {
    await MetaEvents.logEvent('fb_mobile_initiated_checkout', {
      fb_num_items: numItems,
      fb_currency: currency,
      fb_price: totalPrice,
    });
  },

  /**
   * Test event - useful for debugging
   */
  test: async () => {
    await MetaEvents.logEvent('test_event', {
      timestamp: new Date().toISOString(),
      test_parameter: 'test_value',
    });
  },

  /**
   * Track event ticket view/details page
   * Use this when users view an event's details
   */
  viewEventDetails: async (eventId: string, eventName: string, price?: number) => {
    await MetaEvents.viewContent(eventId, 'event');
    if (__DEV__) {
      console.log(`🔵 [Meta SDK] Viewed event: ${eventName} (${eventId})`);
    }
  },

  /**
   * Track ticket purchase - KEY EVENT FOR CAMPAIGN OPTIMIZATION
   * This is your main conversion event for value-based campaigns
   */
  purchaseTicket: async (ticketId: string, eventName: string, price: number, currency: string = 'EUR', quantity: number = 1) => {
    await MetaEvents.logPurchase(price * quantity, currency, {
      fb_content_id: ticketId,
      fb_content_type: 'ticket',
      fb_num_items: quantity,
      event_name: eventName,
    });
    if (__DEV__) {
      console.log(`🔵 [Meta SDK] Purchase: ${quantity}x ${eventName} = ${price * quantity} ${currency}`);
    }
  },

  /**
   * Track add to favorites (similar to add to cart)
   * Good for engagement campaigns
   */
  addToFavorites: async (eventId: string, eventName: string) => {
    await MetaEvents.logEvent('fb_mobile_add_to_wishlist', {
      fb_content_id: eventId,
      fb_content_type: 'event',
      event_name: eventName,
    });
  },
};

export default MetaEvents;
