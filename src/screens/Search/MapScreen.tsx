import React, { useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';

import {useUserStore} from '@store';

import CustomMap from '@screens/Search/CustomMap';
import MapsCarousel from './MapsCarousel';
import SearchHeader from './SearchHeader';

import { Theme } from '@theme';

const MapScreen = ({navigation}) => {
  const mapRef = useRef(null);
  const carouselRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [visibleEvents, setVisibleEvents] = useState([]);
  const [showEvents, setShowEvents] = useState(false);
  const {isHuaweiDevice} = useUserStore();

  return (
    <SafeAreaView style={styles.container}>
      <SearchHeader onPress={() => navigation.navigate('SearchScreen')} />
      <View style={{ flex: 1 }}>
        <CustomMap
          ref={mapRef}
          showEvents={showEvents}
          setShowEvents={setShowEvents}
          visibleEvents={visibleEvents}
          setVisibleEvents={setVisibleEvents}
          selectedEventId={selectedEventId}
          setSelectedEventId={setSelectedEventId}
          carouselRef={carouselRef}
          isProgrammaticScrollRef={isProgrammaticScrollRef}
          isHuaweiDevice={isHuaweiDevice}
        />
       {showEvents ? <MapsCarousel
          ref={carouselRef}
          visibleEvents={visibleEvents}
          mapRef={mapRef}
          setSelectedEventId={setSelectedEventId}
          isProgrammaticScrollRef={isProgrammaticScrollRef}
          isHuaweiDevice={isHuaweiDevice}
        /> : null}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300], zIndex: 20 },
});

export default MapScreen;
