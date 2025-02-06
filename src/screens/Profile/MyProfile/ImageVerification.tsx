import { Image, StyleSheet, View } from 'react-native';
import Header from '../components/Header';
import ButtonPair from '@components/buttons/ButtonPair';
import { useMutation } from '@tanstack/react-query';
import { updateUser } from '@api';
import { openCamera } from '../helpers/imagePickerUtils';

const ImageVerification = ({ route, navigation }) => {
  const { base64Image, mode } = route.params;

  const handleSuccess = (base64Image: string, mode: 'camera' | 'upload') => {
    navigation.navigate('ImageVerification', { base64Image, mode });
  };

  const screenConfig = {
    ['camera']: {
      title: 'Take a photo',
      primaryButtonLabel: 'Upload',
      secondaryButtonLabel: 'Retake photo',
    },
    ['upload']: {
      title: 'Upload photo',
      primaryButtonLabel: 'Upload',
      secondaryButtonLabel: '',
    },
  };

  return (
    <View style={styles.container}>
      <View style={{ flex: 1 }}>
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
              handleSuccess(base64ImageNew, 'camera');
            }
          }}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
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
