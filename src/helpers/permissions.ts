import { Alert, AppState, Platform, NativeModules } from 'react-native';
import { openSettings, check, PERMISSIONS, request, requestNotifications, RESULTS } from 'react-native-permissions';

const { LocationPermissionModule } = NativeModules;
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
    // On Android 11+, if the grant is "Only this time" (FLAG_PERMISSION_ONE_TIME) and the
    // permission is still active (same process session), react-native-permissions returns
    // GRANTED without showing any dialog. We call requestPermissions() unconditionally via
    // a native module — Android re-shows the dialog for active one-time grants so the user
    // can re-confirm or upgrade to "While using the app" (EVP-12453).
    if (Platform.OS === 'android' && LocationPermissionModule) {
      const oneTimeResult: string = await LocationPermissionModule.requestIfOneTime();
      if (oneTimeResult === 'granted') {
        logEvent('location_permission_granted', {
          platform: Platform.OS,
          userId: useUserStore.getState().user?.id || 'unknown',
        });
        onPermissionsGranted();
        return;
      } else if (oneTimeResult === 'denied') {
        onDeny?.();
        logEvent('location_permission_denied', {
          platform: Platform.OS,
          userId: useUserStore.getState().user?.id || 'unknown',
        });
        return;
      } else if (oneTimeResult === 'blocked') {
        if (showSettingsAlert) {
          Alert.alert(
            'Location Permission Required',
            'Location access is blocked. Please enable it in Settings to view the map with your current location.',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => onDeny?.() },
              {
                text: 'Open Settings',
                onPress: () => {
                  const subscription = AppState.addEventListener('change', async (nextAppState) => {
                    if (nextAppState === 'active') {
                      subscription.remove();
                      const newResult = await check(permission);
                      if (newResult === RESULTS.GRANTED) {
                        logEvent('location_permission_granted', {
                          platform: Platform.OS,
                          userId: useUserStore.getState().user?.id || 'unknown',
                        });
                        onPermissionsGranted();
                      } else {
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
        return;
      }
      // oneTimeResult === 'use_default': not a one-time grant, proceed as normally granted
    }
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
                if (nextAppState === 'active') {
                  subscription.remove();
                  const newResult = await check(permission);
                  if (newResult === RESULTS.GRANTED) {
                    logEvent('location_permission_granted', {
                      platform: Platform.OS,
                      userId: useUserStore.getState().user?.id || 'unknown',
                    });
                    onPermissionsGranted();
                  } else {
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
      break;
    case RESULTS.BLOCKED:
      break;
    default:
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
                  onSettingsPress?.();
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

        if (result === RESULTS.GRANTED) {
          permissionGranted = true;
        } else if (result === RESULTS.BLOCKED) {
          // Permission permanently denied, show alert to open settings
          Alert.alert('Enable Notifications', 'Please enable notifications in settings to receive important updates.', [
            { text: 'Cancel', style: 'cancel', onPress: () => onDeny?.() },
            {
              text: 'Open Settings',
              onPress: () => {
                onSettingsPress?.();
                openSettings();
              },
            },
          ]);
          return;
        } else if (result === RESULTS.DENIED) {
          // User denied, but can ask again - continue onboarding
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
      onDeny?.();
    }
  } catch (error) {
    console.error('Error requesting push notification permission:', error);
    // Call onDeny when there's an error since permission wasn't granted
    onDeny?.();
  }
};
