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
    let permission;
    if (Platform.OS === 'ios') {
      permission = PERMISSIONS.IOS.PHOTO_LIBRARY; 
    } else {
      permission = Platform.Version >= 33 ? PERMISSIONS.ANDROID.READ_MEDIA_IMAGES : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;
    }
    const status = await check(permission);
    setPhotoLibraryPermission(status);
    return status;
  };

  const requestPhotoLibraryPermission = async () => {
    let permission;
    if (Platform.OS === 'ios') {
      permission = PERMISSIONS.IOS.PHOTO_LIBRARY; 
    } else {
      permission = Platform.Version >= 33 ? PERMISSIONS.ANDROID.READ_MEDIA_IMAGES : PERMISSIONS.ANDROID.READ_EXTERNAL_STORAGE;
    }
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
