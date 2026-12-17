import { StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import { Theme } from '@theme';

const SIZE = 40;
const BORDER = 2;
const INNER = SIZE - BORDER * 2;
// Largest square inside the inner circle: a contained logo never touches the round edge
const LOGO = Math.floor(INNER / Math.SQRT2);

type Props = {
  imageUrl?: string | null;
  /** Logos: fit the whole image on white inside the circle instead of filling (and cropping) it. */
  isLogo?: boolean;
};

/**
 * Event image pin drawn as a plain view on top of the static event details map.
 * Visually matches the Search map's EventMarker, but is not a map Marker — so there is
 * no native bitmap snapshot and the image can't get stuck blank on Android.
 */
const VenuePin = ({ imageUrl, isLogo = false }: Props) => (
  <View style={[styles.pin, isLogo && styles.logoPin]}>
    {imageUrl ? (
      <FastImage
        source={{ uri: imageUrl, priority: FastImage.priority.high }}
        style={isLogo ? styles.logo : styles.image}
        resizeMode={isLogo ? FastImage.resizeMode.contain : FastImage.resizeMode.cover}
      />
    ) : null}
  </View>
);

const styles = StyleSheet.create({
  pin: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: BORDER,
    borderColor: Theme.colors.white,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  image: {
    width: INNER,
    height: INNER,
    borderRadius: INNER / 2,
    // Venue logos are often transparent PNGs: fill behind them instead of showing the map through
    backgroundColor: Theme.colors.white,
  },
  logoPin: {
    backgroundColor: Theme.colors.white,
  },
  logo: {
    width: LOGO,
    height: LOGO,
  },
});

export default VenuePin;
