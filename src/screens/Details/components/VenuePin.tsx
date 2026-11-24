import { StyleSheet, View } from 'react-native';
import FastImage from 'react-native-fast-image';

import { Theme } from '@theme';

const SIZE = 40;
const BORDER = 2;
const INNER = SIZE - BORDER * 2;

/**
 * Event image pin drawn as a plain view on top of the static event details map.
 * Visually matches the Search map's EventMarker, but is not a map Marker — so there is
 * no native bitmap snapshot and the image can't get stuck blank on Android.
 */
const VenuePin = ({ imageUrl }: { imageUrl?: string | null }) => (
  <View style={styles.pin}>
    {imageUrl ? (
      <FastImage
        source={{ uri: imageUrl, priority: FastImage.priority.high }}
        style={styles.image}
        resizeMode={FastImage.resizeMode.cover}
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
  },
});

export default VenuePin;
