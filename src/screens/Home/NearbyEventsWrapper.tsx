import React, { useEffect, useState } from 'react';
import { useT } from '@transifex/react';
import { StyleSheet, View, Image } from 'react-native';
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
  const { nearbyEvents, loading, hasLocationPermission, requestPermission } = useNearbyEvents();

  // Trigger animation when skeleton disappears and events are loaded
  useEffect(() => {
    if (!loading && !isLoading && nearbyEvents.length > 0 && lottieRef.current) {
      // Small delay to ensure LottieView is mounted
      setTimeout(() => {
        lottieRef.current?.play();
      }, 100);
    }
  }, [loading, isLoading, nearbyEvents.length]);

  const handleRequestPermission = async () => {
    await requestPermission();
  };

  // If permission is granted and loading, show skeleton
  if (loading || isLoading) {
    return (
      <>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: isLoading ? -16 : 0 }}>
          <HomeSectionHeader id="nearby" title={t('Near me')} isLoading={true} />
        </View>
        <NearbyEventsSection
          onPressHeart={onPressHeart}
          isLoading={true}
          nearbyEvents={nearbyEvents}
          loading={loading}
          hasLocationPermission={hasLocationPermission}
        />
      </>
    );
  }

  // If no permission, show the banner
  if (!hasLocationPermission) {
    return <NearbyEventsNoPermissions onRequestPermission={handleRequestPermission} />;
  }

  if (!nearbyEvents || nearbyEvents.length === 0) {
    // No events found, hide the whole section
    return null;
  }

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingBottom: 1 }}>
        <HomeSectionHeader id="nearby" title={t('Near me')} isLoading={false} />
        <LottieView loop={false} autoPlay={false} source={marker} style={styles.marker} ref={lottieRef} />
      </View>
      <NearbyEventsSection
        onPressHeart={onPressHeart}
        isLoading={false}
        nearbyEvents={nearbyEvents}
        loading={loading}
        hasLocationPermission={hasLocationPermission}
      />
    </>
  );
};

const styles = StyleSheet.create({
  marker: { width: 28, height: 36, marginLeft: -24, top: -4 },
});

export default NearbyEventsWrapper;
