import { AppRegistry, LogBox } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

LogBox.ignoreLogs(['Error: The native RNVectorIcons API is not available']);

AppRegistry.registerComponent(appName, () => App);
