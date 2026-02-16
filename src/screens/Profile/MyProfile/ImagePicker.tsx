import React, { forwardRef, useCallback, useState } from 'react';
import { View, Text, Alert, StyleSheet, Platform } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import { openSettings, RESULTS } from 'react-native-permissions';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { useT } from '@transifex/react';

import usePermissions from '../../../hooks/usePermissions';
import { openCamera, openPhotoLibrary } from '../helpers/imagePickerUtils';

import ImagePickerOption from './ImagePickerOption';
import Spacer from '@components/Spacer';
import ButtonPair from '@components/buttons/ButtonPair';

import { Theme } from '@theme';
import { ImagePickerMode } from '@types';
import { PROFILE_ROUTES } from '../../../constants/routes';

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
  const t = useT();
  const { cameraPermission, photoLibraryPermission, requestCameraPermission, requestPhotoLibraryPermission } =
    usePermissions();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [showClearPhotoVerification, setShowClearVerification] = useState(false);

  const showAlert = useCallback((message: string) => {
    Alert.alert(t('Permission Denied'), message, [
      { text: t('Open Settings'), onPress: () => openSettings() },
      { text: t('Cancel'), style: 'cancel' },
    ]);
  }, []);

  const handleSuccess = useCallback(
    (base64Image: string, mode: typeof ImagePickerMode) => {
      navigation.navigate(PROFILE_ROUTES.MY_PROFILE, { base64Image });
    },
    [navigation],
  );

  const handlePermissionCheck = async (
    permission: string,
    requestPermission: () => Promise<string>,
    openFunction: () => Promise<string | null>,
    message: string,
    mode: typeof ImagePickerMode,
  ) => {
    onDismiss();
    if (permission === RESULTS.GRANTED) {
      const base64Image = await openFunction();
      if (base64Image) handleSuccess(base64Image, mode);
    } else if (permission !== RESULTS.UNAVAILABLE) {
      const newStatus = await requestPermission();
      if (newStatus === RESULTS.GRANTED) {
        const base64Image = await openFunction();
        if (base64Image) handleSuccess(base64Image, mode);
      } else {
        showAlert(message);
      }
    }
  };

  const handleOpenCamera = () => {
    handlePermissionCheck(
      cameraPermission,
      requestCameraPermission,
      openCamera,
      t('Camera access is required to take a picture.'),
      ImagePickerMode.CAMERA,
    );
    setWantsToClearPhoto(false);
  };

  const handleOpenPhotoLibrary = () => {
    handlePermissionCheck(
      photoLibraryPermission,
      requestPhotoLibraryPermission,
      openPhotoLibrary,
      t('Photo library access is required to select an image.'),
      ImagePickerMode.GALLERY,
    );
    setWantsToClearPhoto(false);
  };

  const handleClearPhoto = () => setShowClearVerification(true);

  const clearPhotoVerification = () => {
    onDismiss();
    setWantsToClearPhoto(true);
    setShowClearVerification(false);
  };

  return (
    <View style={{ width: '100%' }}>
      <ActionSheet ref={ref} gestureEnabled indicatorStyle={styles.indicator} onClose={onDismiss} useBottomSafeAreaPadding={false}>
        {showClearPhotoVerification ? (
          <View style={styles.container}>
            <Spacer spacing={16} />
            <Text style={styles.title}>{t('Remove photo')}</Text>
            <Spacer spacing={24} />
            <Text style={styles.subtitle}>{t('Are you sure you want to remove your photo?')}</Text>
            <Spacer spacing={24} />
            <ButtonPair
              secondaryLabel={t('Cancel')}
              primaryLabel={t('Yes')}
              onSecondaryPress={() => setShowClearVerification(false)}
              onPrimaryPress={clearPhotoVerification}
              horizontal
            />
            <Spacer spacing={Platform.OS === 'ios' ? 48 : 32} />
          </View>
        ) : (
          <View style={styles.container}>
            <Spacer spacing={16} />
            <Text style={styles.title}>{t('Edit profile photo')}</Text>
            <Spacer spacing={24} />
            <ImagePickerOption iconName="camera" title={t('Take a photo')} onPress={handleOpenCamera} />
            <Spacer spacing={8} />
            <ImagePickerOption iconName="images" title={t('Select from library')} onPress={handleOpenPhotoLibrary} />
            {profilePhoto ? (
              <>
                <Spacer spacing={8} />
                <ImagePickerOption iconName="xmark-circle" title={t('Remove photo')} onPress={handleClearPhoto} />
              </>
            ) : null}
            <Spacer spacing={24} />
          </View>
        )}
      </ActionSheet>
    </View>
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
  },
  title: {
    fontFamily: Theme.fonts.fontFamily.semibold,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.black,
  },
  subtitle: {
    fontFamily: Theme.fonts.fontFamily.normal,
    fontSize: Theme.fonts.fontSize.body1,
    color: Theme.colors.black,
  },
});

export default ImagePicker;
