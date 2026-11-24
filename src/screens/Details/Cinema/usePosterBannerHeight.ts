import { useEffect, useState } from 'react';
import { Image, useWindowDimensions } from 'react-native';

// Standard movie poster ratio (2:3), used until the real image size is known
const DEFAULT_ASPECT_RATIO = 3 / 2;

/**
 * Banner height that shows the whole poster at full screen width:
 * screen width × (poster height / poster width).
 */
export const usePosterBannerHeight = (posterUrl: string | undefined) => {
  const { width } = useWindowDimensions();
  const [aspectRatio, setAspectRatio] = useState(DEFAULT_ASPECT_RATIO);

  useEffect(() => {
    if (!posterUrl) return;
    let cancelled = false;
    Image.getSize(
      posterUrl,
      (w, h) => {
        if (!cancelled && w > 0 && h > 0) setAspectRatio(h / w);
      },
      () => {}, // keep the default ratio if the size can't be read
    );
    return () => {
      cancelled = true;
    };
  }, [posterUrl]);

  return Math.round(width * aspectRatio);
};
