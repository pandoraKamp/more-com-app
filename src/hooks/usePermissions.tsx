import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

const usePermissions = () => {
  const [cameraPermission, setCameraPermission] = useState(RESULTS.UNAVAILABLE);
  const [photoLibraryPermission, setPhotoLibraryPermission] = useState(RESULTS.UNAVAILABLE);

  const checkCameraPermission = async () => {
    const permission = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    const status = await check(permission);
    setCameraPermission(status);
    return status;
  };

  const requestCameraPermission = async () => {
    const permission = Platform.OS === 'ios' ? PERMISSIONS.IOS.CAMERA : PERMISSIONS.ANDROID.CAMERA;
    const status = await request(permission);
    setCameraPermission(status);
    return status;
  };

  const checkPhotoLibraryPermission = async () => {
    // On Android, the system photo picker (used for avatar selection) handles its
    // own access — no READ_MEDIA_IMAGES permission is needed or declared.
    if (Platform.OS === 'android') {
      setPhotoLibraryPermission(RESULTS.GRANTED);
      return RESULTS.GRANTED;
    }
    const permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
    const status = await check(permission);
    setPhotoLibraryPermission(status);
    return status;
  };

  const requestPhotoLibraryPermission = async () => {
    if (Platform.OS === 'android') {
      setPhotoLibraryPermission(RESULTS.GRANTED);
      return RESULTS.GRANTED;
    }
    const permission = PERMISSIONS.IOS.PHOTO_LIBRARY;
    const status = await request(permission);
    setPhotoLibraryPermission(status);
    return status;
  };

  useEffect(() => {
    checkCameraPermission();
    checkPhotoLibraryPermission();
  }, []);

  return {
    cameraPermission,
    photoLibraryPermission,
    requestCameraPermission,
    requestPhotoLibraryPermission,
  };
};

export default usePermissions;
