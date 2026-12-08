import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import WhiteLogo from './WhiteLogo';

import { Theme } from '@theme';

const placeholder = require('../../../../assets/images/placeholder.png');

type Props = {
  bannerUrl: string | null;
  logoUrl: string | null;
  /** Called once the banner and the logo (whichever exist) have loaded. */
  onReady?: () => void;
};

/**
 * Square venue cover: the banner cropped to a square, with the logo centred on top in white.
 * Without a banner the logo sits on the dark brand colour; with neither, the generic placeholder.
 */
const VenueCover: React.FC<Props> = ({ bannerUrl, logoUrl, onReady }) => {
  const [bannerDone, setBannerDone] = useState(!bannerUrl);
  const [logoDone, setLogoDone] = useState(!logoUrl);
  const onBannerLoadEnd = useCallback(() => setBannerDone(true), []);
  const onLogoLoad = useCallback(() => setLogoDone(true), []);

  useEffect(() => {
    if (!bannerDone || !logoDone) return;
    // One more frame so the decoded images are on screen before the skeleton lifts
    const frame = requestAnimationFrame(() => onReady?.());
    return () => cancelAnimationFrame(frame);
  }, [bannerDone, logoDone, onReady]);

  if (!bannerUrl && !logoUrl) {
    return <FastImage source={placeholder} style={styles.cover} resizeMode={FastImage.resizeMode.cover} />;
  }

  return (
    <View style={[styles.cover, styles.container]}>
      {bannerUrl ? (
        <>
          <FastImage
            source={{ uri: bannerUrl }}
            style={StyleSheet.absoluteFill}
            resizeMode={FastImage.resizeMode.cover}
            // Load end, not load: a broken banner must not keep the skeleton up
            onLoadEnd={onBannerLoadEnd}
          />
          {/* Keeps the white logo readable on light banners */}
          {logoUrl ? <View style={styles.scrim} /> : null}
        </>
      ) : null}
      {logoUrl ? (
        <View style={styles.logo}>
          <WhiteLogo uri={logoUrl} onLoad={onLogoLoad} />
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  // Square, full-width image like the event poster
  cover: {
    aspectRatio: 1,
    width: '100%',
    alignSelf: 'center',
    borderRadius: 8,
    overflow: 'hidden',
  },
  container: {
    backgroundColor: Theme.colors.darkBlue[900],
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  logo: {
    width: '100%',
    height: '100%',
  },
});

export default VenueCover;
