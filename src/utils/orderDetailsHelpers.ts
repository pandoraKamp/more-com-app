import dayjs from 'dayjs';
import Config from 'react-native-config';
import Toast from 'react-native-toast-message';
import { Platform, Share, Linking, Alert } from 'react-native';
import RNCalendarEvents from 'react-native-calendar-events';

import type { OrderDetails } from '../types/orderDetails';
import { OrderDetailsToastTypes } from '../constants/toast';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { useOrdersStore } from '@store';


/**
 * Add event to device calendar
 */
export const addToCalendar = async (orderDetails: OrderDetails): Promise<boolean> => {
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

    // Check if event was already added via our app
    const { calendarEventsAdded, addCalendarEvent } = useOrdersStore.getState();
    if (calendarEventsAdded.includes(orderDetails.playId)) {
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
        text1: 'This event is already in your calendar.',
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

    // iOS: negative minutes (offset from event start)
    // Android: CalendarContract.Reminders.MINUTES needs positive values (minutes PRIOR to event)
    const oneDayInMinutes = 1440;
    const twoHoursInMinutes = 120;

    const alarms =
      Platform.OS === 'ios'
        ? [{ date: -oneDayInMinutes }, { date: -twoHoursInMinutes }]
        : [{ date: oneDayInMinutes }, { date: twoHoursInMinutes }];

    const eventConfig: any = {
      startDate,
      endDate,
      location: `${orderDetails.venueName}, ${orderDetails.venueAddress}, ${orderDetails.venueCity}`,
      notes: `Order ID: ${orderDetails.id}\nOrganizer: ${orderDetails.producerName}`,
      alarms,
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
      addCalendarEvent(orderDetails.playId);
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
        text1: 'Event added to your calendar successfully.',
      });
      return true;
    }
    return false;
  } catch (error) {
    Toast.show({
      ...OrderDetailsToastTypes[TOAST_TYPES.ERROR],
      text1: error.message || 'Failed to add event to calendar.',
    });
    return false;
  }
};

/**
 * Share order details
 */
export const shareOrder = async (orderDetails: OrderDetails, tickets: any[]) => {
  try {
    const ticketCount = tickets.length;
    const totalTickets = ticketCount > 1 ? `${ticketCount} tickets` : '1 ticket';
    const contentId = tickets[0]?.contentId;
    const url = `https://more.com/order-details/${contentId}`;
    const message = `
🎟️ My Tickets - ${orderDetails.eventName}
📅 ${orderDetails.customDate} at ${orderDetails.customTime}
📍 ${orderDetails.venueName}
${orderDetails.venueAddress}, ${orderDetails.venueCity}
🎫 ${totalTickets}
🆔 Order: ${orderDetails.id}
Organized by ${orderDetails.producerName}
    `.trim();

    // On Android, the url property is ignored - must include URL in message
    const shareContent = Platform.OS === 'android' ? { message: `${message}\n\n${url}` } : { message, url };

    const result = await Share.share(shareContent);

    if (result.action === Share.sharedAction) {
      Toast.show({
        ...OrderDetailsToastTypes[TOAST_TYPES.SUCCESS],
        text1: 'Order details shared successfully.',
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
