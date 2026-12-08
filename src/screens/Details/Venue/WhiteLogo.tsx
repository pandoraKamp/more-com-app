import React, { useEffect, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Svg, { Defs, FeColorMatrix, FeComposite, Filter, Image } from 'react-native-svg';

import { loadLogo, LUMA, peekLogo, type LoadedLogo, type LogoBackground } from '../../../utils/logoBackground';

type Props = {
  uri: string;
  style?: StyleProp<ViewStyle>;
  /** The logo image has loaded and is drawn. */
  onLoad?: () => void;
};

// Doubled so mid-tone lettering (e.g. a dark blue) still comes out fully white, not translucent
const GAIN = 2;
// Ignores slight noise/gradients in an opaque background so it doesn't show as a faint haze
const BACKGROUND_MARGIN = 0.04;

/**
 * Colour matrix turning the logo's lettering white and its background transparent. RGB is always
 * white; only the alpha row depends on the background (clamped to 0..1 by the filter):
 * - transparent: GAIN * (alpha - luminance). Dark lettering shows, the transparent area stays hidden.
 * - light:       GAIN * (bgLuminance - margin - luminance). Darker-than-background lettering shows.
 * - dark:        GAIN * (luminance - bgLuminance - margin). Lighter-than-background lettering shows.
 */
const whiteLogoMatrix = (background: LogoBackground) => {
  const white = [0, 0, 0, 0, 1];
  let alpha: number[];
  if (background.kind === 'transparent') {
    alpha = [-GAIN * LUMA.r, -GAIN * LUMA.g, -GAIN * LUMA.b, GAIN, 0];
  } else if (background.kind === 'light') {
    alpha = [-GAIN * LUMA.r, -GAIN * LUMA.g, -GAIN * LUMA.b, 0, GAIN * (background.luminance - BACKGROUND_MARGIN)];
  } else {
    alpha = [GAIN * LUMA.r, GAIN * LUMA.g, GAIN * LUMA.b, 0, -GAIN * (background.luminance + BACKGROUND_MARGIN)];
  }
  return [...white, ...white, ...white, ...alpha].join(' ');
};

// Unreadable logos (not a PNG, network error): assume the common case, dark lettering
const FALLBACK_BACKGROUND: LogoBackground = { kind: 'transparent' };

/**
 * Logo recoloured to white with a transparent background, fitted like resizeMode="contain".
 * The background (transparent / light / dark) is read from the PNG's top-left pixel first, so the
 * filter knows which side is lettering; nothing renders until then, to avoid a flash of a block.
 * Drawn from the already-downloaded bytes (data URI), not a second download.
 *
 * Not `tintColor`: palette PNG logos (black colours + a tRNS alpha table) have no real alpha
 * channel for iOS template tinting, which fills the whole image (white rectangle), and logos on an
 * opaque background would be a white rectangle anyway. FastImage's own tint also crashes on its
 * empty placeholder image.
 */
const WhiteLogo: React.FC<Props> = ({ uri, style, onLoad }) => {
  // Usually ready on the first render: useVenueDetailsData preloads it while the skeleton shows
  const [logo, setLogo] = useState<LoadedLogo | undefined>(() => peekLogo(uri));

  useEffect(() => {
    const ready = peekLogo(uri);
    setLogo(ready);
    if (ready) return;
    let active = true;
    loadLogo(uri).then((result) => {
      if (active) setLogo(result);
    });
    return () => {
      active = false;
    };
  }, [uri]);

  if (!logo) return null;
  const background = logo.background ?? FALLBACK_BACKGROUND;

  return (
    <Svg width="100%" height="100%" style={style}>
      <Defs>
        <Filter id="whiteLogo">
          <FeColorMatrix in="SourceGraphic" type="matrix" values={whiteLogoMatrix(background)} result="white" />
          {/* Keep the result only where the logo itself is drawn. The light/dark matrices don't use
              the source alpha, so transparent pixels (e.g. the letterbox around a fitted logo, alpha 0
              and luminance 0) would otherwise turn white on a light-background logo. */}
          <FeComposite in="white" in2="SourceGraphic" operator="in" />
        </Filter>
      </Defs>
      <Image
        href={{ uri: logo.dataUri ?? uri }}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        filter="url(#whiteLogo)"
        onLoad={onLoad}
      />
    </Svg>
  );
};

export default WhiteLogo;
