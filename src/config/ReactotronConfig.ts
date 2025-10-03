import { Platform } from 'react-native';
import Reactotron from 'reactotron-react-native';
import { NativeModules } from 'react-native';
import reactotronZustand from 'reactotron-plugin-zustand';
import { useAuthStore } from '../store/useAuthStore';
import { useUserStore } from '../store/useUserStore';
import { useNotificationsStore } from '../store/useNotificationsStore';
import useEventStore from '../store/useEventsStore';
import { useOrdersStore } from '../store/useOrdersStore';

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
      // For iOS wireless debugging, use your Mac's local IP
      const localIP = '192.168.2.63';
      console.log(`Reactotron connecting to: ${localIP}`);
      return localIP;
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

export default Reactotron;
