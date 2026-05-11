import { Platform } from 'react-native';
import Reactotron from 'reactotron-react-native';
import reactotronZustand from 'reactotron-plugin-zustand';
import axios from 'axios';
import { useAuthStore } from '../store/useAuthStore';
import { useUserStore } from '../store/useUserStore';
import { useNotificationsStore } from '../store/useNotificationsStore';
import useEventStore from '../store/useEventsStore';
import { useOrdersStore } from '../store/useOrdersStore';
import { useReservationStore } from '../store/useReservationStore';

declare global {
  interface Console {
    tron: typeof Reactotron;
  }
}

// Get local IP for wireless debugging
const getReactotronHost = () => {
  if (__DEV__) {
    if (Platform.OS === 'android') {
      // For Android with USB, use adb reverse
      // Run: adb reverse tcp:9090 tcp:9090
      console.log('Reactotron connecting to: localhost (use adb reverse tcp:9090 tcp:9090)');
      return 'localhost';
    } else {
      // For iOS simulator, use localhost
      // For physical iOS device, replace with your Mac's local IP address
      console.log('Reactotron connecting to: localhost');
      return 'localhost';
    }
  }
  return 'localhost';
};

if (__DEV__) {
  const tron = Reactotron.configure({
    name: 'More App',
    host: getReactotronHost(),
    port: 9090,
  })
    .useReactNative({
      networking: {
        ignoreContentTypes: /^(image)\/.*$/i,
        ignoreUrls: /\/(logs|symbolicate)$/,
      },
      editor: false,
      errors: false,
      overlay: false,
    })
    .use(require('reactotron-react-native').networking())
    .use(
      reactotronZustand({
        stores: [
          { name: 'auth', store: useAuthStore },
          { name: 'user', store: useUserStore },
          { name: 'notifications', store: useNotificationsStore },
          { name: 'events', store: useEventStore },
          { name: 'orders', store: useOrdersStore },
          { name: 'reservation', store: useReservationStore },
        ],
        omitFunctionKeys: true,
      })
    )
    .connect();

  // Add custom commands
  tron.onCustomCommand({
    command: 'clearAuthStore',
    handler: () => {
      // You can add logic to clear auth store if needed
    },
    title: 'Clear Auth Store',
    description: 'Clears the authentication store',
  });

  tron.onCustomCommand({
    command: 'logAppState',
    handler: () => {
      // Import stores dynamically to avoid circular dependencies
      import('../store').then(({ useEventStore, useUserStore, useAuthStore, useNotificationsStore, useOrdersStore }) => {
        const eventState = useEventStore.getState();
        const userState = useUserStore.getState();
        const authState = useAuthStore.getState();
        const notificationState = useNotificationsStore.getState();
        const orderState = useOrdersStore.getState();

        tron.display({
          name: 'Current App State',
          value: {
            events: eventState,
            user: userState,
            auth: authState,
            notifications: notificationState,
            orders: orderState,
          },
          preview: 'All store states',
        });
      });
    },
    title: 'Log App State',
    description: 'Logs all store states to Reactotron',
  });

  // Clear on app start
  tron.clear();

  // Make tron available globally for debugging
  console.tron = tron;

  // Log app startup
  tron.log('🚀 More App started with Reactotron');
}

// Setup axios tracking - call this AFTER auth interceptors are set up
export const setupReactotronAxiosTracking = () => {
  if (__DEV__ && console.tron) {
    // Set up axios request tracking
    axios.interceptors.request.use(
      (config) => {
        console.tron.log(`📤 API Request: ${config.method?.toUpperCase()} ${config.url}`);
        if (config.data) {
          console.tron.display({
            name: `Request Body: ${config.method?.toUpperCase()} ${config.url}`,
            value: config.data,
            preview: JSON.stringify(config.data).substring(0, 50),
          });
        }
        return config;
      },
      (error) => {
        console.tron.error(`❌ Request Error: ${error.message}`);
        return Promise.reject(error);
      }
    );

    // Set up axios response tracking
    axios.interceptors.response.use(
      (response) => {
        console.tron.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url} - ${response.status}`);
        if (response.data) {
          console.tron.display({
            name: `Response: ${response.config.method?.toUpperCase()} ${response.config.url}`,
            value: response.data,
            preview: JSON.stringify(response.data).substring(0, 50),
          });
        }
        return response;
      },
      (error) => {
        console.tron.error(`❌ API Error: ${error.config?.method?.toUpperCase()} ${error.config?.url} - ${error.response?.status || 'Network Error'}`);
        if (error.response?.data) {
          console.tron.display({
            name: `Error Response: ${error.config?.method?.toUpperCase()} ${error.config?.url}`,
            value: error.response.data,
            preview: JSON.stringify(error.response.data).substring(0, 50),
          });
        }
        return Promise.reject(error);
      }
    );

    console.tron.log('✅ Reactotron axios tracking enabled');
  }
};

export default Reactotron;
