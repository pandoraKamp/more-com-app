import dayjs from 'dayjs';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';
import { Platform, Share, Linking, Alert } from 'react-native';
import RNCalendarEvents from 'react-native-calendar-events';

import type { OrderDetails } from '../types/orderDetails';
import { OrderDetailsToastTypes } from '../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { useOrdersStore, useUserStore } from '@store';

/**
 * Format event date/time with custom time and arrival time support
 */
export const formatEventDateTime = (params: {
  eventDateTime: string;
  language: string;
  customTime?: string;
  customDate?: string;
  arrivalTime?: string;
}): string => {
  const { eventDateTime, language, customTime, customDate, arrivalTime } = params;

  if (customTime) {
    return customDate
      ? `${customDate}, ${customTime}`
      : `${dayjs(eventDateTime).locale(language).format('ddd DD MMM YYYY')}, ${customTime}`;
  }

  if (arrivalTime !== '') {
    return dayjs(eventDateTime).locale(language).format('ddd DD MMM YYYY');
  }

  return dayjs(eventDateTime).locale(language).format('ddd DD MMM YYYY, HH:mm');
};

/**
 * Add event to device calendar
 */
export const addToCalendar = async (t: any, orderDetails: OrderDetails): Promise<boolean> => {
  const eventProperties = useOrdersStore.getState().eventProperties;

  try {
    // Request calendar permissions
    const permission = await RNCalendarEvents.requestPermissions();

    if (permission !== 'authorized') {
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
        text1: 'Calendar permission not granted.',
      });
      return false;
    }

    const startDate = dayjs(orderDetails.eventDateTime).toISOString();
    // Assume 3-hour duration if not specified
    const endDate = dayjs(orderDetails.eventDateTime)
      .add(eventProperties?.duration || 360, 'minutes')
      .toISOString();

    // Android requires a calendar ID - get the primary calendar
    let calendarId: string | undefined;
    if (Platform.OS === 'android') {
      const calendars = await RNCalendarEvents.findCalendars();

      // Filter to only writable calendars (allowsModifications)
      const writableCalendars = calendars.filter((cal) => cal.allowsModifications !== false);

      // Priority: 1. Primary calendar, 2. Google calendar, 3. First writable calendar
      const primaryCalendar =
        writableCalendars.find((cal) => cal.isPrimary) ||
        writableCalendars.find((cal) => cal.source?.toLowerCase().includes('google')) ||
        writableCalendars.find((cal) => cal.title?.toLowerCase().includes('google')) ||
        writableCalendars[0];

      if (!primaryCalendar) {
        Toast.show({
          ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
          text1: 'No writable calendar found. Please ensure your calendar is synced.',
        });
        return false;
      }
      calendarId = primaryCalendar.id;
    }

    const eventConfig: any = {
      startDate,
      endDate,
      location: `${orderDetails.venueName}, ${orderDetails.venueAddress}, ${orderDetails.venueCity}`,
      notes: `Order ID: ${orderDetails.id}\nOrganizer: ${orderDetails.producerName}`,
    };

    // Add calendar ID for Android
    if (calendarId) {
      eventConfig.calendarId = calendarId;
    }

    // Pass sync option for Android to ensure reminders are synced to Google Calendar
    const options = Platform.OS === 'android' ? { sync: true } : undefined;
    const eventId = await RNCalendarEvents.saveEvent(orderDetails.eventName, eventConfig, options as any);

    console.log('[Calendar] Event created with ID:', eventId);

    if (eventId) {
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
        text1: t('Event added to your calendar successfully.'),
      });
      return true;
    }
    return false;
  } catch (error) {
    Toast.show({
      ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
      text1: error.message || t('Failed to add event to calendar.'),
    });
    return false;
  }
};

/**
 * Apply Unicode strikethrough to text using combining long stroke overlay (U+0336)
 * Uses Array.from() to properly handle multi-byte characters like emojis
 */
const applyStrikethrough = (text: string): string => {
  return Array.from(text)
    .map((char) => char + '\u0336')
    .join('');
};

/**
 * Share order details
 * Handles different order statuses:
 * - Completed: Shows active tickets/products
 * - Cancelled: Shows tickets/products with strikethrough + "Cancelled" status
 * - Pending payment (reserve & pay later / unpaid service fee): Shows "Pending payment" status
 * @param t - Translation function from @transifex/react
 */
export const shareOrder = async (
  orderDetails: OrderDetails,
  tickets: any[],
  t: (key: string, params?: Record<string, any>) => string,
) => {
  const language = useUserStore.getState()?.selectedLanguage?.code ?? 'el';

  try {
    const contentId = tickets[0]?.contentId;
    const url = `https://more.com/order-details/${contentId}`;
    const formattedDateTime = formatEventDateTime({
      eventDateTime: orderDetails.eventDateTime,
      language,
      customTime: orderDetails.customTime,
      customDate: orderDetails.customDate,
    });

    // Determine order status
    const isCancelled = orderDetails.status === 'CN';
    const isPendingPayment =
      orderDetails.status === 'PE' || (orderDetails.status === 'IN' && orderDetails.isUnpaidServiceFee);

    // Build tickets/products line
    let ticketsProductsLine = '';
    // For cancelled orders, use total counts; for active orders, use active counts
    const ticketCount = isCancelled
      ? orderDetails.totalTickets ?? 0
      : isPendingPayment
      ? orderDetails.pendingTicketsCount ?? 0
      : orderDetails.ticketsCount ?? 0;
    const productCount = isCancelled
      ? orderDetails.totalProducts ?? 0
      : isPendingPayment
      ? orderDetails.pendingProductsCount ?? 0
      : orderDetails.productsCount ?? 0;

    const ticketText = ticketCount > 0 ? (ticketCount > 1 ? `${ticketCount} ${t('tickets')}` : `1 ${t('ticket')}`) : '';

    const productText =
      productCount > 0 ? (productCount > 1 ? `${productCount} ${t('products')}` : `1 ${t('product')}`) : '';

    if (ticketText || productText) {
      const combined = [ticketText, productText].filter(Boolean).join(', ');
      // Apply strikethrough for cancelled orders (text only)
      if (isCancelled) {
        ticketsProductsLine = `🎫 ${applyStrikethrough(combined)}\n`;
      } else {
        ticketsProductsLine = `🎫 ${combined}\n`;
      }
    }

    // Build order ID line with status suffix
    let orderIdLine = `🆔 ${t('Order No:')} ${orderDetails.id}`;

    if (isCancelled) {
      orderIdLine += ` - ${t('Cancelled')}`;
    } else if (isPendingPayment) {
      orderIdLine += ` - ${t('Pending payment')}`;
    }

    // Build organizer line
    const organizerLine = t('Organized by') + ` ${orderDetails.producerName}`;

    const message = `
🎟️ ${orderDetails.eventName}
📅 ${formattedDateTime}
📍 ${orderDetails.venueName}
${orderDetails.venueAddress}, ${orderDetails.venueCity}
${ticketsProductsLine}${orderIdLine}
${organizerLine}
    `.trim();

    // On Android, the url property is ignored - must include URL in message
    const shareContent = Platform.OS === 'android' ? { message: `${message}\n\n${url}` } : { message, url };

    const result = await Share.share(shareContent);

    if (result.action === Share.sharedAction) {
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
        text1: t('Order details shared successfully.'),
      });
    }
  } catch (error) {
    Toast.show(OrderDetailsToastTypes[TOAST_TYPES.ERROR]);
  }
};

/**
 * Open venue location in Google Maps
 */
export const openInGoogleMaps = (orderDetails: OrderDetails) => {
  const address = `${orderDetails.venueName}, ${orderDetails.venueAddress}, ${orderDetails.venueCity}`;
  const encodedAddress = encodeURIComponent(address);

  const scheme = Platform.select({
    ios: 'maps:0,0?q=',
    android: 'geo:0,0?q=',
  });

  const url = Platform.select({
    ios: `${scheme}${encodedAddress}`,
    android: `${scheme}${encodedAddress}`,
  });

  Linking.canOpenURL(url!)
    .then((supported) => {
      if (supported) {
        return Linking.openURL(url!);
      } else {
        // Fallback to Google Maps web
        const webUrl = `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
        return Linking.openURL(webUrl);
      }
    })
    .catch((error) => {
      console.error('[Maps] Error opening maps:', error);
      Alert.alert('Error', 'Could not open maps. Please try again.');
    });
};

/**
 * Get Google Maps static image URL for embedded preview
 */
export const getGoogleMapsStaticImage = (
  orderDetails: OrderDetails,
  width: number = 600,
  height: number = 300,
): string => {
  const address = `${orderDetails.venueName}, ${orderDetails.venueAddress}, ${orderDetails.venueCity}`;
  const encodedAddress = encodeURIComponent(address);
  const apiKey = 'YOUR_GOOGLE_MAPS_API_KEY'; // TODO: Add to environment config

  // Google Maps Static API
  return `https://maps.googleapis.com/maps/api/staticmap?center=${encodedAddress}&zoom=15&size=${width}x${height}&markers=color:red%7C${encodedAddress}&key=${apiKey}`;
};

/**
 * Get Google Maps embed URL for WebView
 */
export const getGoogleMapsEmbedUrl = (orderDetails: OrderDetails): string => {
  const address = `${orderDetails.venueName}, ${orderDetails.venueAddress}, ${orderDetails.venueCity}`;
  const encodedAddress = encodeURIComponent(address);

  // Google Maps Embed API (requires API key in production)
  return `https://www.google.com/maps/embed/v1/place?key=YOUR_GOOGLE_MAPS_API_KEY&q=${encodedAddress}`;
};

/**
 * Format address for display
 */
export const formatVenueAddress = (orderDetails: OrderDetails): string => {
  return `${orderDetails.venueName}\n${orderDetails.venueAddress}\n${orderDetails.venueCity}, ${orderDetails.venueArea}`;
};

/**
 * Constructs payment URL for pending orders
 * Based on ASPX implementation: ../../_api/reservations/handle-donation/{transactionId}
 */
export const getPaymentUrl = (contentId: string): string => {
  return `${Config.BASE_URL_HOME}/pay/${contentId}`;
};

/**
 * Constructs service fee payment URL
 * Based on ASPX implementation: ../../_api/reservations/handle-service-fee/{transactionId}
 */
export const getServiceFeePaymentUrl = (transactionId: string): string => {
  return `${Config.BASE_URL_HOME}/_api/reservations/handle-service-fee/${transactionId}`;
};
