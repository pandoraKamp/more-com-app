import React, { forwardRef, useState } from 'react';
import { View, Text, Alert, StyleSheet } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { RESULTS } from 'react-native-permissions';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';

import usePermissions from '../../../hooks/usePermissions';
import { openCamera, openPhotoLibrary } from '../helpers/imagePickerUtils';

import ImagePickerOption from './ImagePickerOption';
import Spacer from '@components/Spacer';
import ButtonPair from '@components/buttons/ButtonPair';

import { Theme } from '@theme';
import { ImagePickerMode } from '@types';

type RootStackParamList = {
  ImageVerification: { base64Image: string; mode: typeof ImagePickerMode }; 
};

const ImagePicker = forwardRef<
  ActionSheetRef,
  {
    onDismiss: () => void;
    profilePhoto: string;
    setWantsToClearPhoto: (wantsToClearPhoto: boolean) => void;
  }
>((props, ref) => {
  const { onDismiss, profilePhoto, setWantsToClearPhoto } = props;
  const { cameraPermission, photoLibraryPermission, requestCameraPermission, requestPhotoLibraryPermission } =
    usePermissions();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showClearPhotoVerification, setShowClearVerification] = useState(false);
  
  const handleSuccess = (base64Image: string, mode: typeof ImagePickerMode) => {
    navigation.navigate('ImageVerification', { base64Image, mode });
  };

  const handleOpenCamera = async () => {
    onDismiss();
    if (cameraPermission === RESULTS.GRANTED) {
      const base64Image = await openCamera();
      if (base64Image) {
        handleSuccess(base64Image, ImagePickerMode.CAMERA);
      }
    } else if (cameraPermission !== RESULTS.UNAVAILABLE)  {
      const newStatus = await requestCameraPermission();
      if (newStatus === RESULTS.GRANTED) {
        const base64Image = await openCamera();
        if (base64Image) {
          handleSuccess(base64Image,  ImagePickerMode.CAMERA);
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
        handleSuccess(base64Image,  ImagePickerMode.GALLERY);
      }
    } else {
      const newStatus = await requestPhotoLibraryPermission();
      if (newStatus === RESULTS.GRANTED) {
        const base64Image = await openPhotoLibrary();
        if (base64Image) {
          handleSuccess(base64Image,  ImagePickerMode.GALLERY);
        }
      } else {
        Alert.alert('Permission Denied', 'Photo library access is required to select an image.');
      }
    }
  };

  const handleClearPhoto = () => {
    setShowClearVerification(true);
  };

  const clearPhotoVerification = () => {
    onDismiss();
    setWantsToClearPhoto(true);
  };

  return (
    <ActionSheet ref={ref} gestureEnabled indicatorStyle={styles.indicator} onClose={onDismiss}>
      {showClearPhotoVerification ? (
        <View style={styles.container}>
          <Spacer spacing={16} />
          <Text style={styles.title}>Remove photo</Text>
          <Spacer spacing={24} />
          <Text style={styles.subtitle}>Are you sure you want to remove your photo?</Text>
          <Spacer spacing={24} />
          <ButtonPair
            secondaryLabel={'Cancel'}
            primaryLabel={'Yes'}
            onSecondaryPress={() => setShowClearVerification(false)}
            onPrimaryPress={clearPhotoVerification}
            horizontal
          />
        </View>
      ) : (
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
              <ImagePickerOption iconName="xmark-circle" title="Remove photo" onPress={handleClearPhoto} />
            </>
          ) : null}
        </View>
      )}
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
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
    color: '#000000',
  },
});

export default ImagePicker;
