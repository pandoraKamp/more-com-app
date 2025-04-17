import React, { useRef, useState } from 'react';
import { SafeAreaView, StyleSheet, View } from 'react-native';

import { Theme } from '@theme';
import CustomMap from '@screens/Search/CustomMap';
import MapsCarousel from './MapsCarousel';
import SearchBox from './SearchBox';

const MapScreen = () => {
  const mapRef = useRef(null);
  const flatListRef = useRef(null);
  const isProgrammaticScrollRef = useRef(false);
  const [searchPhrase, setSearchPhrase] = useState<string>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  return (
    <SafeAreaView style={styles.container}>
      <SearchBox searchPhrase={searchPhrase} setSearchPhrase={setSearchPhrase} />
      <View style={{ flex: 1 }}>
        <CustomMap
          ref={mapRef}
          selectedEventId={selectedEventId}
          setSelectedEventId={setSelectedEventId}
          flatListRef={flatListRef}
          isProgrammaticScrollRef={isProgrammaticScrollRef}
        />
        <MapsCarousel
          ref={flatListRef}
          mapRef={mapRef}
          setSelectedEventId={setSelectedEventId}
          isProgrammaticScrollRef={isProgrammaticScrollRef}
        />
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Theme.colors.grey[300], zIndex: 20 },
});

export default MapScreen;
