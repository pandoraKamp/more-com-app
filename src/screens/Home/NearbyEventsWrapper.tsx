import React from 'react';
import { useT } from '@transifex/react';
import NearbyEventsSection from './NearbyEventsSection';
import HomeSectionHeader from './HomeSectionHeader';
import { useNearbyEvents } from '../../hooks/useNearbyEvents';
import { Text, View } from 'react-native';
import FastImage from 'react-native-fast-image';

type NearbyEventsWrapperProps = {
  onPressHeart: (id: number) => void;
  isLoading?: boolean;
};
const marker = require('../../../assets/images/marker.png');

const NearbyEventsWrapper = ({ onPressHeart, isLoading }: NearbyEventsWrapperProps) => {
  const t = useT();
  const { nearbyEvents, loading, hasLocationPermission } = useNearbyEvents();

  if (!loading && !hasLocationPermission) {
    // Show banner if no permission
    return (
      <View>
        <Text>{t('Location permission is required to show nearby events.')}</Text>
      </View>
    );
  }
  // Hide entire section (including header) if no events and permission is granted
  const shouldHideSection = !loading && !isLoading && (!nearbyEvents || nearbyEvents.length === 0);

  if (shouldHideSection) {
    return null;
  }

  // Show section with header for: loading, no permission, or when events exist
  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <HomeSectionHeader id="nearby" title={t('Near me')} isLoading={isLoading || false} />
        <FastImage source={marker} style={{ width: 28, height: 36, marginLeft: -24, top:-4 }} />
      </View>
      <NearbyEventsSection onPressHeart={onPressHeart} isLoading={isLoading} />
    </>
  );
};

export default NearbyEventsWrapper;
