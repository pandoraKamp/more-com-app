import { Platform } from 'react-native';
import { PERMISSIONS, request, RESULTS } from 'react-native-permissions';

export const requestLocationPermission = async (onPermissionsGranted: () => void) => {
  let permission;

  if (Platform.OS === 'ios') {
    permission = PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;
  } else {
    permission = PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;
  }
  const result = await request(permission);
  if (result === RESULTS.GRANTED) {
    console.log('Location permission granted');
    onPermissionsGranted();
  } else {
    console.log('Location permission not granted:', result);
  }
};
