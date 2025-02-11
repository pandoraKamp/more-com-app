import { Alert } from 'react-native';
import RNFS from 'react-native-fs';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import ImageEditor from "@react-native-community/image-editor";
import { Image } from 'react-native';

const getImageDimensions = (uri: string): Promise<{ width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    Image.getSize(
      uri,
      (width, height) => resolve({ width, height }),
      (error) => reject(error)
    );
  });
};

const cropImage = async (uri: string): Promise<string> => {
  try {
    const { width, height } = await getImageDimensions(uri);
    const squareSize = Math.min(width, height); 
    const offsetX = (width - squareSize) / 2;
    const offsetY = (height - squareSize) / 2;
    return new Promise((resolve, reject) => {
      ImageEditor.cropImage(uri, {
        offset: { x: offsetX, y: offsetY },
        size: { width: squareSize, height: squareSize },
      })
        .then((croppedUri) => {
          console.log('Cropped Image URI:', croppedUri);
          resolve(croppedUri);
        })
        .catch((error) => {
          console.error('Error cropping image:', error);
          reject(error);
        });
    });
  } catch (error) {
    console.error('Error getting image dimensions:', error);
    throw error;
  }
};


const convertToBase64 = async (uri: string): Promise<string | null> => {
  try {
    if (!uri) throw new Error('Invalid URI');
    const croppedImage = await cropImage(uri);
    if (!croppedImage || !croppedImage.path) {
      throw new Error('Invalid cropped image path');
    }
    const croppedPath = croppedImage.path;
    const base64String = await RNFS.readFile(croppedPath, 'base64');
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
