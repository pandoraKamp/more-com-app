import React, { useEffect } from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';

import { useNearbyEvents } from '../../hooks/useNearbyEvents';

import NearbyEventsSection from './NearbyEventsSection';
import HomeSectionHeader from './HomeSectionHeader';
import NearbyEventsNoPermissions from './NearbyEventsNoPermissions';

type NearbyEventsWrapperProps = {
  onPressHeart: (id: number) => void;
  isLoading?: boolean;
};

const marker = require('../../../assets/animations/marker.json');

const NearbyEventsWrapper = ({ onPressHeart, isLoading }: NearbyEventsWrapperProps) => {
  const t = useT();
  const lottieRef = React.useRef<LottieView>(null);
  const { nearbyEvents, loading, hasLocationPermission } = useNearbyEvents();

  // Declaratively trigger animation when loading completes and we have events
  useEffect(() => {
    if (!loading && !isLoading && nearbyEvents.length > 0 && lottieRef.current) {
      lottieRef.current.play();
    }
  }, [loading, isLoading, nearbyEvents.length]);

  if (!loading && !hasLocationPermission) {
    // Show banner if no permission
    return <NearbyEventsNoPermissions />;
  }
  // Hide entire section (including header) if no events and permission is granted
  const shouldHideSection = !loading && !isLoading && (!nearbyEvents || nearbyEvents.length === 0);

  if (shouldHideSection) {
    return null;
  }

  // Show section with header for: loading, no permission, or when events exist
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: isLoading ? -16 : 0 }}>
        <HomeSectionHeader id="nearby" title={t('Near me')} isLoading={isLoading || loading} />
        {!isLoading && !loading ? <LottieView loop source={marker} style={styles.marker} ref={lottieRef} /> : null}
      </View>
      <NearbyEventsSection onPressHeart={onPressHeart} isLoading={isLoading} />
    </>
  );
};

const styles = StyleSheet.create({
  marker: { width: 28, height: 36, marginLeft: -24, top: -4 },
});

export default NearbyEventsWrapper;
