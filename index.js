import { AppRegistry, LogBox } from 'react-native';
import { name as appName } from './app.json';
import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';

// Import Reactotron config BEFORE anything else in dev mode (synchronous)
if (__DEV__) {
  require('./src/config/ReactotronConfig');
}

// Import App AFTER Reactotron is configured
import App from './App';

LogBox.ignoreLogs(['Error: The native RNVectorIcons API is not available']);

// Register background handler - wrapped to ensure Firebase is initialized
try {
  setBackgroundMessageHandler(getMessaging(), async remoteMessage => {
    console.log('Message handled in the background!', remoteMessage);
  });
} catch (error) {
  console.warn('Failed to set background message handler:', error);
}

AppRegistry.registerComponent(appName, () => App);
