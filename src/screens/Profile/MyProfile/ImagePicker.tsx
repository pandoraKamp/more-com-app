import React, { forwardRef } from 'react';
import { View, Text, Alert, StyleSheet, Platform } from 'react-native';
import ActionSheet, { ActionSheetRef } from 'react-native-actions-sheet';
import ImagePickerOption from './ImagePickerOption';
import Spacer from '@components/Spacer';
import { Theme } from '@theme';

const ImagePicker = forwardRef<ActionSheetRef>((_, ref) => {
  const openCamera = async () => {};

  const openPhotoLibrary = async () => {};

  return (
    <ActionSheet ref={ref} gestureEnabled indicatorStyle={styles.indicator}>
      <View style={styles.container}>
        <Spacer spacing={16} />
        <Text style={styles.title}>Edit profile photo</Text>
        <Spacer spacing={24} />
        <ImagePickerOption iconName="camera" title="Take a photo" onPress={openCamera} />
        <Spacer spacing={8} />
        <ImagePickerOption iconName="images" title="Select from library" onPress={openPhotoLibrary} />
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
    color: '#00000',
  },
});

export default ImagePicker;
