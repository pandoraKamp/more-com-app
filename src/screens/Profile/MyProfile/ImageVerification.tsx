import { Image, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useT } from '@transifex/react';

import { openCamera } from '../helpers/imagePickerUtils';

import Header from '../Header';
import ButtonPair from '@components/buttons/ButtonPair';

import { ImagePickerMode } from '@types';
import { PROFILE_ROUTES } from '../../../constants/routes';

const ImageVerification = ({ route, navigation }) => {
  const { base64Image, mode } = route.params;
  const t = useT();

  const handleSuccess = (base64Image: string, mode: typeof ImagePickerMode) => {
    navigation.navigate(PROFILE_ROUTES.IMAGE_VERIFICATION, { base64Image, mode });
  };

  const screenConfig = {
    [ImagePickerMode.CAMERA]: {
      title: t('Take a photo'),
      primaryButtonLabel: t('Upload'),
      secondaryButtonLabel: t('Retake photo'),
    },
    [ImagePickerMode.GALLERY]: {
      title: t('Upload photo'),
      primaryButtonLabel: t('Upload'),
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
          onPrimaryPress={() => navigation.navigate(PROFILE_ROUTES.MY_PROFILE, { base64Image })}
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
