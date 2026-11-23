import { useT } from '@transifex/react';
import MapView from 'react-native-maps';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';
import Toast from 'react-native-toast-message';

import { useEventDetailsStore } from '@store';

import Spacer from '@components/Spacer';
import { IconButton } from '@components/buttons';
import VenuePin from './VenuePin';

import { Theme } from '@theme';
import { greyscaleMapStyle } from '../../../constants/mapStyles';
import { TOAST_TYPES } from '@components/toasts/toastTypes';
import { EventDetailsToastTypes } from '../../../constants/toast';

// ~450m of latitude — street-level around the venue. Lower = more zoomed in.
const MAP_DELTA = Platform.OS === 'ios' ? 0.0015 : 0.0025;

const MapSection = () => {
  const t = useT();
  const venueLongitude = useEventDetailsStore((state) => state.venueLongitude);
  const venueLatitude = useEventDetailsStore((state) => state.venueLatitude);
  const venueName = useEventDetailsStore((state) => state.content?.playVenue);
  const venueAddress = useEventDetailsStore((state) => state.content?.venueAddress);
  const venueCity = useEventDetailsStore((state) => state.content?.venueCity);
  const imageUrl = useEventDetailsStore((state) => state.content?.bannerUrl);
  if (!venueLongitude || !venueLatitude) {
    return null;
  }

  const latitude = parseFloat(venueLatitude);
  const longitude = parseFloat(venueLongitude);
  const isIOS = Platform.OS === 'ios';

  const handleMapPress = async () => {
    const coords = `${latitude},${longitude}`;
    const label = encodeURIComponent([venueName, venueAddress].filter(Boolean).join(', ') || coords);
    // Apple Maps on iOS, default maps app (usually Google Maps) on Android
    const nativeUrl = isIOS ? `maps:?ll=${coords}&q=${label}` : `geo:${coords}?q=${coords}(${label})`;
    const webUrl = `https://www.google.com/maps/search/?api=1&query=${coords}`;
    try {
      await Linking.openURL(nativeUrl);
    } catch {
      Linking.openURL(webUrl).catch(() => {});
    }
  };

  // Plain function (not useCallback): hooks can't run after the early `return null` above
  const copyToClipboard = () => {
    if (!venueAddress) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (Clipboard as any).setString(venueAddress, { android: { toast: false } });
    Toast.show({
      ...EventDetailsToastTypes[TOAST_TYPES.SUCCESS],
      text1: 'Copied',
    });
  };

  return (
    <>
      <Spacer spacing={24} />
      <Text style={styles.sectionHeaderText}>{t('Location')}</Text>
      <Spacer spacing={8} />
      <View style={styles.row}>
        <View>
          <Text style={styles.venueName}>{venueName}</Text>
          <Text style={styles.venueAddress}>
            {venueAddress}
            {venueCity ? `, ${venueCity}` : ''}
          </Text>
        </View>
        <IconButton name={'copy'} onPress={copyToClipboard} size={28} />
      </View>
      <Spacer spacing={8} />
      {/* iOS MapView ignores its own borderRadius — clip it with a wrapper instead */}
      <Pressable
        style={styles.mapContainer}
        onPress={handleMapPress}
        accessibilityRole="button"
        accessibilityLabel={venueName ?? t('Location')}
      >
        {/* The native map would otherwise swallow taps (Android), so it ignores touches and the Pressable gets them */}
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <MapView
            style={StyleSheet.absoluteFill}
            initialRegion={{ latitude, longitude, latitudeDelta: MAP_DELTA, longitudeDelta: MAP_DELTA }}
            customMapStyle={isIOS ? [] : greyscaleMapStyle}
            // 'standard' (not the shared 'mutedStandard') so street names show — colour is removed by the overlay
            mapType="standard"
            userInterfaceStyle="light"
            showsPointsOfInterests={false}
            showsBuildings={false}
          />
        </View>
        {/* Apple Maps can't take customMapStyle — desaturate it with a blend overlay */}
        {isIOS && <View pointerEvents="none" style={styles.greyscaleOverlay} />}
        {/* The map is static, so the venue is always at the centre: draw the pin as a plain view on
            top (both platforms) instead of a map Marker, which on Android snapshots the image to a
            bitmap and often freezes it blank before the image has loaded */}
        <View pointerEvents="none" style={styles.centerPin}>
          <VenuePin imageUrl={imageUrl} />
        </View>
      </Pressable>
    </>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  mapContainer: {
    width: '100%',
    height: 165,
    borderRadius: 8,
    overflow: 'hidden',
  },
  greyscaleOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Theme.colors.white,
    mixBlendMode: 'saturation',
  },
  centerPin: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderText: {
    fontSize: Theme.fonts.fontSize.body1,
    fontFamily: Theme.fonts.fontFamily.extrabold,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  venueName: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.semibold,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
  venueAddress: {
    fontSize: Theme.fonts.fontSize.body2,
    fontFamily: Theme.fonts.fontFamily.normal,
    color: Theme.colors.darkBlue[900],
    includeFontPadding: false,
  },
});

export default MapSection;
