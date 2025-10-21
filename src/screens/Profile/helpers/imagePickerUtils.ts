import { Alert } from 'react-native';
import RNFS from 'react-native-fs';
import { launchCamera, launchImageLibrary, Asset } from 'react-native-image-picker';
import ImageEditor from '@react-native-community/image-editor';
import ImageResizer from 'react-native-image-resizer';

const fixImageOrientation = async (uri: string, originalWidth: number, originalHeight: number): Promise<{ uri: string; width: number; height: number }> => {
  try {
    const rotatedImage = await ImageResizer.createResizedImage(
      uri,
      4000, // max width - large enough to preserve quality
      4000, // max height
      'JPEG',
      100, // quality - keep original quality
      0, // explicit rotation angle
      undefined,
      false, // keepMeta - false means strip EXIF after rotation
      {
        mode: 'contain', // maintain aspect ratio
        onlyScaleDown: true, // don't upscale, only downscale if needed
      }
    );

    return {
      uri: rotatedImage.uri,
      width: rotatedImage.width,
      height: rotatedImage.height,
    };
  } catch (error) {
    console.error('Error fixing image orientation:', error);
    // Return original if rotation fails
    return { uri, width: originalWidth, height: originalHeight };
  }
};

const cropImageToSquare = async (uri: string, width: number, height: number): Promise<string> => {
  try {
    const squareSize = Math.min(width, height);
    const offsetX = (width - squareSize) / 2;
    const offsetY = (height - squareSize) / 2;

    const croppedResult = await ImageEditor.cropImage(uri, {
      offset: { x: offsetX, y: offsetY },
      size: { width: squareSize, height: squareSize },
    });

    // ImageEditor.cropImage returns an object with uri property, not a string
    return typeof croppedResult === 'string' ? croppedResult : croppedResult.uri;
  } catch (error) {
    console.error('Error cropping image:', error);
    throw error;
  }
};

const processAndCropImage = async (asset: Asset): Promise<string | null> => {
  try {
    if (!asset.uri) throw new Error('Invalid URI');
    if (!asset.width || !asset.height) throw new Error('Image dimensions are required');

    // Step 1: Fix orientation using EXIF detection and ImageResizer
    const { uri: orientedUri, width, height } = await fixImageOrientation(
      asset.uri,
      asset.width,
      asset.height
    );

    // Step 2: Crop to square using the correctly oriented dimensions
    const croppedUri = await cropImageToSquare(orientedUri, width, height);

    // Step 3: Convert the cropped image to base64
    const base64String = await RNFS.readFile(croppedUri.replace('file://', ''), 'base64');

    // Step 4: Clean up temporary files
    try {
      await RNFS.unlink(orientedUri.replace('file://', ''));
      await RNFS.unlink(croppedUri.replace('file://', ''));
    } catch (cleanupError) {
      console.log('Error cleaning up temp files:', cleanupError);
    }

    return `data:image/jpeg;base64,${base64String}`;
  } catch (error) {
    console.error('Error processing image:', error);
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
        cameraType: 'back',
        presentationStyle: 'fullScreen',
      },
      async (response) => {
        if (response.didCancel) {
          console.log('User cancelled camera');
          resolve(null);
        } else if (response.errorMessage) {
          Alert.alert('Error', response.errorMessage);
          reject(response.errorMessage);
        } else if (response.assets && response.assets.length > 0) {
          const asset = response.assets[0];
          const base64Image = await processAndCropImage(asset);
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
    launchImageLibrary({
      mediaType: 'photo',
    }, async (response) => {
      if (response.didCancel) {
        resolve(null);
      } else if (response.errorMessage) {
        Alert.alert('Error', response.errorMessage);
        reject(response.errorMessage);
      } else if (response.assets && response.assets.length > 0) {
        const asset = response.assets[0];
        const base64Image = await processAndCropImage(asset);
        resolve(base64Image);
      } else {
        resolve(null);
      }
    });
  });
};

export { openCamera, openPhotoLibrary };
