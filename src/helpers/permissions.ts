import { Alert, Platform } from 'react-native';
import { openSettings, PERMISSIONS, request, requestNotifications, RESULTS } from 'react-native-permissions';
import messaging, { registerDeviceForRemoteMessages } from '@react-native-firebase/messaging';

export const requestLocationPermission = async (onPermissionsGranted: () => void) => {
  let permission;

  if (Platform.OS === 'ios') {
    permission = PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
  } else {
    permission = PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
  }
  const result = await request(permission);
  if (result === RESULTS.GRANTED) {
    onPermissionsGranted();
  } else {
    console.log('Location permission not granted:', result);
  }
};

export const requestBiometricsPermissions = async (onPermissionsGranted: () => void) => {
  let permission;

  if (Platform.OS === 'ios') {
    permission = PERMISSIONS.IOS.FACE_ID;
  } else {
    permission = PERMISSIONS.ANDROID.BODY_SENSORS;
  }

  const result = await request(permission);

  switch (result) {
    case RESULTS.GRANTED:
      onPermissionsGranted();
      break;
    case RESULTS.DENIED:
      console.log('Biometrics permission denied by user');
      break;
    case RESULTS.BLOCKED:
      console.log('Biometrics permission blocked (user must enable in settings)');
      break;
    default:
      console.log('Biometrics permission status:', result);
  }
};

export const requestNotificationPermission = async (onPermissionsGranted: () => void) => {
  try {
    let permissionGranted = false;

    if (Platform.OS === 'ios') {
      const { status } = await requestNotifications(['alert', 'sound', 'badge']);

      if (status === RESULTS.BLOCKED || status === RESULTS.DENIED) {
        Alert.alert('Enable Notifications', 'Please enable notifications in settings to stay updated.', [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => openSettings() },
        ]);
        return;
      }

      if (status === RESULTS.GRANTED) {
        permissionGranted = true;
      }
    } else {
      const result = await request(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
      if (result === RESULTS.GRANTED) {
        permissionGranted = true;
      }
    }

    if (permissionGranted) {
      // Request Firebase messaging permission
      await messaging().registerDeviceForRemoteMessages();

      const authStatus = await messaging().requestPermission();
      if (
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL
      ) {
        const fcmToken = await messaging().getToken();
        console.log('FCM Token:', fcmToken);
        // Send token to your backend to receive push notifications
      } else {
        console.log('Firebase messaging permission not granted');
      }
      onPermissionsGranted();
    }
  } catch (error) {
    console.error('Error requesting push notification permission:', error);
  }
};
