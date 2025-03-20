import { Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { openCamera } from '../helpers/imagePickerUtils';

import Header from '../components/Header';
import ButtonPair from '@components/buttons/ButtonPair';

import { ImagePickerMode } from '@types';

const ImageVerification = ({ route, navigation }) => {
  const { base64Image, mode } = route.params;

  const handleSuccess = (base64Image: string, mode: typeof ImagePickerMode) => {
    navigation.navigate('ImageVerification', { base64Image, mode });
  };

  const screenConfig = {
    [ImagePickerMode.CAMERA]: {
      title: 'Take a photo',
      primaryButtonLabel: 'Upload',
      secondaryButtonLabel: 'Retake photo',
    },
    [ImagePickerMode.GALLERY]: {
      title: 'Upload photo',
      primaryButtonLabel: 'Upload',
      secondaryButtonLabel: '',
    },
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.subContainer}>
        <Header title={screenConfig[mode].title} />
        <Image source={{ uri: base64Image }} style={styles.photo} />
      </View>
      <View style={styles.buttonContainer}>
        <ButtonPair
          primaryLabel={screenConfig[mode].primaryButtonLabel}
          secondaryLabel={screenConfig[mode].secondaryButtonLabel}
          onPrimaryPress={() => navigation.navigate('MyProfile', { base64Image })}
          onSecondaryPress={async () => {
            const base64ImageNew = await openCamera();
            if (base64ImageNew) {
              handleSuccess(base64ImageNew, ImagePickerMode.CAMERA);
            }
          }}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  subContainer: { flex: 1, alignItems: 'center' },
  buttonContainer: {
    paddingBottom: 40,
    width: '100%',
  },
  photo: {
    width: 332,
    height: 332,
    borderRadius: 162,
  },
});

export default ImageVerification;
