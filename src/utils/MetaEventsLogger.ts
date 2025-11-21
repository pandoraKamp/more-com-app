import { AppEventsLogger } from 'react-native-fbsdk-next';

/**
 * Helper utility for logging Meta/Facebook events
 * Provides a consistent interface for event tracking throughout the app
 */

export const MetaEvents = {
  /**
   * Log a custom event
   */
  logEvent: (eventName: string, parameters?: Record<string, any>) => {
    try {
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
  logPurchase: (amount: number, currency: string = 'EUR', parameters?: Record<string, any>) => {
    try {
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
  addToCart: (contentId: string, contentType: string, price: number, currency: string = 'EUR') => {
    MetaEvents.logEvent('fb_mobile_add_to_cart', {
      fb_content_id: contentId,
      fb_content_type: contentType,
      fb_currency: currency,
      fb_price: price,
    });
  },

  /**
   * Standard event: View Content
   */
  viewContent: (contentId: string, contentType: string) => {
    MetaEvents.logEvent('fb_mobile_content_view', {
      fb_content_id: contentId,
      fb_content_type: contentType,
    });
  },

  /**
   * Standard event: Search
   */
  search: (searchString: string) => {
    MetaEvents.logEvent('fb_mobile_search', {
      fb_search_string: searchString,
    });
  },

  /**
   * Standard event: Complete Registration
   */
  completeRegistration: (registrationMethod?: string) => {
    MetaEvents.logEvent('fb_mobile_complete_registration', {
      fb_registration_method: registrationMethod || 'unknown',
    });
  },

  /**
   * Standard event: Initiated Checkout
   */
  initiateCheckout: (numItems: number, totalPrice: number, currency: string = 'EUR') => {
    MetaEvents.logEvent('fb_mobile_initiated_checkout', {
      fb_num_items: numItems,
      fb_currency: currency,
      fb_price: totalPrice,
    });
  },

  /**
   * Test event - useful for debugging
   */
  test: () => {
    MetaEvents.logEvent('test_event', {
      timestamp: new Date().toISOString(),
      test_parameter: 'test_value',
    });
  },

  /**
   * Track event ticket view/details page
   * Use this when users view an event's details
   */
  viewEventDetails: (eventId: string, eventName: string, price?: number) => {
    MetaEvents.viewContent(eventId, 'event');
    if (__DEV__) {
      console.log(`🔵 [Meta SDK] Viewed event: ${eventName} (${eventId})`);
    }
  },

  /**
   * Track ticket purchase - KEY EVENT FOR CAMPAIGN OPTIMIZATION
   * This is your main conversion event for value-based campaigns
   */
  purchaseTicket: (ticketId: string, eventName: string, price: number, currency: string = 'EUR', quantity: number = 1) => {
    MetaEvents.logPurchase(price * quantity, currency, {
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
  addToFavorites: (eventId: string, eventName: string) => {
    MetaEvents.logEvent('fb_mobile_add_to_wishlist', {
      fb_content_id: eventId,
      fb_content_type: 'event',
      event_name: eventName,
    });
  },
};

export default MetaEvents;
