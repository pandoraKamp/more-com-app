import { Platform } from 'react-native';
import Reactotron from 'reactotron-react-native';
import { NativeModules } from 'react-native';

declare global {
  interface Console {
    tron: typeof Reactotron;
  }
}

// Get local IP for Android physical devices
const getReactotronHost = () => {
  // For iOS simulator and Android emulator, use localhost
  if (__DEV__ && Platform.OS === 'android') {
    // For Android emulator, use 10.0.2.2 (maps to localhost on the host machine)
    const scriptURL = NativeModules.SourceCode?.scriptURL;
    const scriptHostname = scriptURL?.split('://')[1]?.split(':')[0];
    return scriptHostname || '10.0.2.2';
  }
  return 'localhost';
};

if (__DEV__) {
  const tron = Reactotron
    .configure({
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
      errors: { veto: stackFrame => false },
      overlay: false,
    })
    .use(require('reactotron-react-native').networking())
    .connect();

  // Add custom commands
  tron.onCustomCommand({
    command: 'clearAuthStore',
    handler: () => {
      console.log('Clearing auth store...');
      // You can add logic to clear auth store if needed
    },
    title: 'Clear Auth Store',
    description: 'Clears the authentication store',
  });

  tron.onCustomCommand({
    command: 'logAppState',
    handler: () => {
      console.log('Current app state logged to Reactotron');
    },
    title: 'Log App State',
    description: 'Logs the current app state',
  });

  // Clear on app start
  tron.clear();

  // Make tron available globally for debugging
  console.tron = tron;

  // Log app startup
  tron.log('🚀 More App started with Reactotron');
}

export default Reactotron;