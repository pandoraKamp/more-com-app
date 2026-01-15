import React from 'react';
import { useT } from '@transifex/react';
import NearbyEventsSection from './NearbyEventsSection';
import HomeSectionHeader from './HomeSectionHeader';
import { useNearbyEvents } from '../../hooks/useNearbyEvents';
import { Text, View } from 'react-native';

type NearbyEventsWrapperProps = {
  onPressHeart: (id: number) => void;
  isLoading?: boolean;
};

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
  const shouldHideSection =
    !loading &&
    !isLoading &&
    (!nearbyEvents || nearbyEvents.length === 0);
  
  if (shouldHideSection) {
    return null;
  }

  // Show section with header for: loading, no permission, or when events exist
  return (
    <>
      <HomeSectionHeader id="nearby" title={t('Near You')} isLoading={isLoading || false} />
      <NearbyEventsSection onPressHeart={onPressHeart} isLoading={isLoading} />
    </>
  );
};

export default NearbyEventsWrapper;
