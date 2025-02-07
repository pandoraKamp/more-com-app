import { Alert } from 'react-native';
import RNFS from 'react-native-fs';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';

const convertToBase64 = async (uri) => {
  try {
    if (!uri) throw new Error('Invalid URI');
    const base64String = await RNFS.readFile(uri, 'base64');
    return `data:image/jpeg;base64,${base64String}`;
  } catch (error) {
    console.error('Error converting image to base64:', error);
    return null;
  }
};

const openCamera = async () => {
    await new Promise((res) => setTimeout(res, 500));
  return new Promise((resolve, reject) => {
    launchCamera(
      {
        mediaType: 'photo',
        saveToPhotos: true,
        cameraType: 'back'
      },
      async (response) => {
        if (response.didCancel) {
          console.log('User cancelled camera');
          resolve(null);
        } else if (response.errorMessage) {
          Alert.alert('Error', response.errorMessage);
          reject(response.errorMessage);
        } else if (response.assets?.length > 0) {
          const base64Image = await convertToBase64(response.assets[0].uri);
          resolve(base64Image);
        } else {
          resolve(null);
        }
      },
    );
  });
};

const openPhotoLibrary = async () => {
  await new Promise((res) => setTimeout(res, 1000));

  return new Promise((resolve, reject) => {
    launchImageLibrary({ mediaType: 'photo' }, async (response) => {
      if (response.didCancel) {
        console.log('User cancelled photo library');
        resolve(null);
      } else if (response.errorMessage) {
        Alert.alert('Error', response.errorMessage);
        reject(response.errorMessage);
      } else if (response.assets?.length > 0) {
        const base64Image = await convertToBase64(response.assets[0].uri);
        resolve(base64Image);
      } else {
        resolve(null);
      }
    });
  });
};

export { openCamera, openPhotoLibrary };
