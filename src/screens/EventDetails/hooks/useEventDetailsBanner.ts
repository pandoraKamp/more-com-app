import { useEffect, useState } from 'react';
import { Animated, Image } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Config from 'react-native-config';
import ImageColors, { ImageColorsResult } from 'react-native-image-colors';
import ImageEditor from '@react-native-community/image-editor';

const BANNER_HEIGHT_BASE = 400;
const SAMPLE_START_FRACTION = 0.1;
const SAMPLE_END_FRACTION = 0.3;

const hexLuminance = (hex: string) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const getIsDarkFromColors = (result: ImageColorsResult): boolean => {
  if (result.platform === 'ios') {
    // After cropping to the top strip, `background` reliably reflects the canvas color.
    const lum = result.background ? hexLuminance(result.background) : 0;
    console.log('[useEventDetailsBanner] iOS | background:', result.background, `(${lum.toFixed(0)})`, '| isDarkImage:', lum < 128);
    return lum < 128;
  }
  if (result.platform === 'android') {
    const lum = result.dominant ? hexLuminance(result.dominant) : 0;
    console.log('[useEventDetailsBanner] Android | dominant:', result.dominant, `(${lum.toFixed(0)})`, '| isDarkImage:', lum < 128);
    return lum < 128;
  }
  return true;
};

export const useEventDetailsBanner = (bannerUrl: string | undefined, scrollY: Animated.Value) => {
  const insets = useSafeAreaInsets();
  const [isDarkImage, setIsDarkImage] = useState(true);

  const bannerImageUrl = bannerUrl ? `${Config.BASE_URL_HOME}/${bannerUrl}` : null;
  const bannerHeight = BANNER_HEIGHT_BASE + insets.top;

  useEffect(() => {
    if (!bannerImageUrl) return;

    Image.getSize(
      bannerImageUrl,
      (width, height) => {
        const cropOffsetY = Math.floor(height * SAMPLE_START_FRACTION);
        const cropHeight = Math.floor(height * (SAMPLE_END_FRACTION - SAMPLE_START_FRACTION));
        console.log('[useEventDetailsBanner] Cropping strip y:', cropOffsetY, 'h:', cropHeight, 'of total h:', height);
        ImageEditor.cropImage(bannerImageUrl, {
          offset: { x: 0, y: cropOffsetY },
          size: { width, height: cropHeight },
        })
          .then(cropped => {
            const croppedUri = typeof cropped === 'string' ? cropped : cropped.uri;
            console.log('[useEventDetailsBanner] Cropped URI:', croppedUri);
            return ImageColors.getColors(croppedUri, { fallback: '#000000', cache: false, key: croppedUri });
          })
          .then(result => setIsDarkImage(getIsDarkFromColors(result)))
          .catch(err => {
            // Fall back to full image analysis if crop fails
            console.warn('[useEventDetailsBanner] Crop failed, falling back to full image:', err);
            ImageColors.getColors(bannerImageUrl, { fallback: '#000000', cache: true, key: bannerImageUrl })
              .then(result => setIsDarkImage(getIsDarkFromColors(result)));
          });
      },
      err => {
        console.warn('[useEventDetailsBanner] getSize failed:', err);
      },
    );
  }, [bannerImageUrl]);

  const statusBarBg = scrollY.interpolate({
    inputRange: [bannerHeight - 50, bannerHeight],
    outputRange: ['rgba(255,255,255,0)', 'rgba(255,255,255,1)'],
    extrapolate: 'clamp',
  });

  return { bannerImageUrl, bannerHeight, isDarkImage, statusBarBg };
};
