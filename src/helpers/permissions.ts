import { Alert, AppState, Platform } from 'react-native';
import { openSettings, check, PERMISSIONS, request, requestNotifications, RESULTS } from 'react-native-permissions';
import {
  getMessaging,
  getToken,
  requestPermission,
  registerDeviceForRemoteMessages,
  AuthorizationStatus,
} from '@react-native-firebase/messaging';
import { useNotificationsStore, useUserStore } from '@store';
import { logEvent } from './analyticsHelper';

export const checkAndLogExistingLocationPermission = async () => {
  const permission =
    Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

  const status = await check(permission);

  if (status === RESULTS.GRANTED) {
    logEvent('location_permission_granted', {
      platform: Platform.OS,
      userId: useUserStore.getState().user?.id || 'unknown',
      source: 'existing_user',
    });
  } else {
    logEvent('location_permission_denied', {
      platform: Platform.OS,
      userId: useUserStore.getState().user?.id || 'unknown',
      source: 'existing_user',
    });
  }
};

export const requestLocationPermission = async (
  onPermissionsGranted: () => void,
  onDeny?: () => void,
  showSettingsAlert?: boolean,
) => {
  let permission;

  if (Platform.OS === 'ios') {
    permission = PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
  } else {
    permission = PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
  }
  const result = await request(permission);
  if (result === RESULTS.GRANTED) {
    logEvent('location_permission_granted', {
      platform: Platform.OS,
      userId: useUserStore.getState().user?.id || 'unknown',
    });
    onPermissionsGranted();
  } else if (result === RESULTS.BLOCKED) {
    // Permission permanently blocked - show alert to open settings
    if (showSettingsAlert) {
      Alert.alert(
        'Location Permission Required',
        'Location access is blocked. Please enable it in Settings to view the map with your current location.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => onDeny?.() },
          {
            text: 'Open Settings',
            onPress: () => {
              // Listen for app returning from settings
              const subscription = AppState.addEventListener('change', async (nextAppState) => {
                console.log('[Permissions] AppState changed:', nextAppState);
                if (nextAppState === 'active') {
                  subscription.remove();
                  const newResult = await check(permission);
                  console.log('[Permissions] Permission after settings:', newResult);
                  if (newResult === RESULTS.GRANTED) {
                    console.log('[Permissions] Logging granted event from settings flow');
                    logEvent('location_permission_granted', {
                      platform: Platform.OS,
                      userId: useUserStore.getState().user?.id || 'unknown',
                    });
                    onPermissionsGranted();
                  } else {
                    console.log('[Permissions] Permission still not granted');
                    onDeny?.();
                  }
                }
              });
              openSettings();
            },
          },
        ],
      );
      logEvent('location_permission_denied', {
        platform: Platform.OS,
        userId: useUserStore.getState().user?.id || 'unknown',
      });
    } else {
      onDeny?.();
    }
  } else if (result === RESULTS.DENIED || result === RESULTS.UNAVAILABLE) {
    onDeny?.();
    logEvent('location_permission_denied', {
      platform: Platform.OS,
      userId: useUserStore.getState().user?.id || 'unknown',
    });
  } else {
    console.log('Location permission not granted:', result);
    onDeny?.();
    logEvent('location_permission_denied', {
      platform: Platform.OS,
      userId: useUserStore.getState().user?.id || 'unknown',
    });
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

export const requestNotificationPermission = async (
  showSettingsAlert?: boolean,
  onPermissionsGranted?: () => void,
  onDeny?: () => void,
  onSettingsPress?: () => void,
) => {
  try {
    let permissionGranted = false;

    if (Platform.OS === 'ios') {
      const { status } = await requestNotifications(['alert', 'sound', 'badge']);

      if (status === RESULTS.BLOCKED || status === RESULTS.DENIED) {
        if (showSettingsAlert) {
          Alert.alert(
            'Notification Permission Required',
            'Notification access is blocked. Please enable it in Settings to receive push notifications.',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => onDeny?.() },
              {
                text: 'Open Settings',
                onPress: () => {
                  console.log('iOS: Open Settings pressed, calling onSettingsPress');
                  onSettingsPress?.();
                  console.log('iOS: onSettingsPress called, opening settings');
                  openSettings();
                },
              },
            ],
          );
        } else {
          onDeny?.();
        }
        return;
      }

      if (status === RESULTS.GRANTED) {
        permissionGranted = true;
      }
    } else {
      // Android 13+ requires POST_NOTIFICATIONS permission
      if (Platform.Version >= 33) {
        const result = await request(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
        console.log('Android notification permission result:', result);

        if (result === RESULTS.GRANTED) {
          permissionGranted = true;
        } else if (result === RESULTS.BLOCKED) {
          // Permission permanently denied, show alert to open settings
          Alert.alert('Enable Notifications', 'Please enable notifications in settings to receive important updates.', [
            { text: 'Cancel', style: 'cancel', onPress: () => onDeny?.() },
            {
              text: 'Open Settings',
              onPress: () => {
                console.log('Android: Open Settings pressed, calling onSettingsPress');
                onSettingsPress?.();
                console.log('Android: onSettingsPress called, opening settings');
                openSettings();
              },
            },
          ]);
          return;
        } else if (result === RESULTS.DENIED) {
          // User denied, but can ask again - continue onboarding
          console.log('Notification permission denied, continuing onboarding');
          onDeny?.();
          return;
        }
      } else {
        // Android < 13 doesn't need runtime permission for notifications
        permissionGranted = true;
      }
    }

    if (permissionGranted) {
      try {
        const messagingInstance = getMessaging();
        // Try Firebase messaging (works on Google Play devices)
        await registerDeviceForRemoteMessages(messagingInstance);

        const authStatus = await requestPermission(messagingInstance);
        if (authStatus === AuthorizationStatus.AUTHORIZED || authStatus === AuthorizationStatus.PROVISIONAL) {
          const fcmToken = await getToken(messagingInstance);
          const setFcmToken = useNotificationsStore.getState().setFcmToken;
          setFcmToken(fcmToken);
        } else {
          console.log('Firebase messaging permission not granted');
        }
      } catch (firebaseError) {
        // Firebase might not be available on Huawei devices (HMS only)
        console.warn('Firebase messaging not available (Huawei device?):', firebaseError);
        // On Huawei devices, you would need to use HMS Push Kit here
        // For now, we'll just log and continue
      }
      onPermissionsGranted?.();
    } else {
      // No permission granted, still continue onboarding
      console.log('Notification permission not granted, continuing onboarding');
      onDeny?.();
    }
  } catch (error) {
    console.error('Error requesting push notification permission:', error);
    // Call onDeny when there's an error since permission wasn't granted
    onDeny?.();
  }
};
