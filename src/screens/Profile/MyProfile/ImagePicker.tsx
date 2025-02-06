import React, { forwardRef } from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { RESULTS } from 'react-native-permissions';
import ImagePickerOption from './ImagePickerOption';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';
import { openCamera, openPhotoLibrary } from '../helpers/imagePickerUtils';
import usePermissions from '../../../hooks/usePermissions';
import { useNavigation } from '@react-navigation/native';

const ImagePicker = forwardRef<
  ActionSheetRef,
  { onDismiss: () => void; profilePhoto: string; setWantsToClearPhoto: (wantsToClearPhoto: boolean) => void }
>((props, ref) => {
  const { onDismiss, profilePhoto, setWantsToClearPhoto } = props;
  const { cameraPermission, photoLibraryPermission, requestCameraPermission, requestPhotoLibraryPermission } =
    usePermissions();
  const navigation = useNavigation();

  const handleSuccess = (base64Image: string, mode: 'camera' | 'upload') => {
    navigation.navigate('ImageVerification', { base64Image, mode });
  };

  const handleOpenCamera = async () => {
    onDismiss();
    if (cameraPermission === RESULTS.GRANTED) {
      const base64Image = await openCamera(); // Await the result
      if (base64Image) {
        handleSuccess(base64Image, 'camera');
      }
    } else {
      const newStatus = await requestCameraPermission();
      if (newStatus === RESULTS.GRANTED) {
        const base64Image = await openCamera();
        if (base64Image) {
          handleSuccess(base64Image, 'camera');
        }
      } else {
        Alert.alert('Permission Denied', 'Camera access is required to take a photo.');
      }
    }
  };

  const handleOpenPhotoLibrary = async () => {
    onDismiss();
    if (photoLibraryPermission === RESULTS.GRANTED) {
      const base64Image = await openPhotoLibrary();
      if (base64Image) {
        handleSuccess(base64Image, 'upload');
      }
    } else {
      const newStatus = await requestPhotoLibraryPermission();
      if (newStatus === RESULTS.GRANTED) {
        const base64Image = await openPhotoLibrary();
        if (base64Image) {
          handleSuccess(base64Image, 'upload');
        }
      } else {
        Alert.alert('Permission Denied', 'Photo library access is required to select an image.');
      }
    }
  };

  const handleClearPhoto = () => {
    onDismiss();
    setWantsToClearPhoto(true);
  };

  return (
    <ActionSheet ref={ref} gestureEnabled indicatorStyle={styles.indicator} onClose={onDismiss}>
      <View style={styles.container}>
        <Spacer spacing={16} />
        <Text style={styles.title}>Edit profile photo</Text>
        <Spacer spacing={24} />
        <ImagePickerOption iconName="camera" title="Take a photo" onPress={handleOpenCamera} />
        <Spacer spacing={8} />
        <ImagePickerOption iconName="images" title="Select from library" onPress={handleOpenPhotoLibrary} />
        {profilePhoto ? (
          <>
            <Spacer spacing={8} />
            <ImagePickerOption iconName="Vector-Stroke" title="Remove photo" onPress={handleClearPhoto} />
          </>
        ) : null}
      </View>
    </ActionSheet>
  );
});

const styles = StyleSheet.create({
  indicator: {
    marginTop: 16,
    width: 48,
    height: 4,
    backgroundColor: Theme.colors.darkBlue[200],
  },
  container: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: '#000000',
  },
});

export default ImagePicker;
