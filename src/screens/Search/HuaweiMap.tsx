import React, { forwardRef, useState } from 'react';
import { FlatList, StyleSheet } from 'react-native';
import HMSMap, { HMSMarker, MapTypes } from '@hmscore/react-native-hms-map';

import { useEventStore } from '@store';

import { GREECE_COORDS } from '../../constants/search';
import { Theme } from '@theme';

type HuaweiMapProps = {
  userLocation: { latitude: number; longitude: number } | null;
  selectedEventId: number;
  setSelectedEventId: (id: number) => void;
  flatListRef: React.RefObject<FlatList>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  onMarkerPress: (eventId: number) => void;
};
const HuaweiMap = forwardRef<HMSMap | null, HuaweiMapProps>((props, ref) => {
  const { venues, events } = useEventStore();
  const { selectedEventId, onMarkerPress, userLocation } = props;
  const [mapClustering, setMapClustering] = useState(true);

  const onCameraIdle = async (e) => {
    const zoom = e?.nativeEvent?.zoom;
    setMapClustering(zoom < 15.85);
  };

  return (
    <HMSMap
      ref={ref}
      useAnimation
      mapType={MapTypes.NORMAL}
      style={StyleSheet.absoluteFillObject}
      camera={{ target: { ...(userLocation || GREECE_COORDS) }, zoom: 10.85 }}
      markerClustering={mapClustering}
      zoomControlsEnabled={true}
      onCameraIdle={onCameraIdle}
      markerClusterTextColor={mapClustering ? -1 : undefined}
      markerClusterColor={mapClustering ? -9551617 : undefined}
    >
      {events.ids.map((eventId: number) => {
        const event = events.byId[eventId];
        return event.venueIds?.map((venueId: number) => {
          const venue = venues.byId[venueId];
          if (!venue) return null;
          return (
            <HMSMarker
              key={`${eventId}_${venueId}`}
              clusterable
              icon={{ uri: eventId === selectedEventId ? 'selected_custom_marker' : 'custom_marker' }}
              coordinate={{
                latitude: venue.latitude,
                longitude: venue.longitude,
              }}
              onClick={() => onMarkerPress(eventId)}
              clickable
            />
          );
        });
      })}
      {userLocation && <HMSMarker coordinate={userLocation} icon={{ uri: 'user_marker' }} />}
    </HMSMap>
  );
});

const styles = {
  cluster: {
    backgroundColor: Theme.colors.purple[500],
    borderRadius: 11,
    height: 22,
    width: 22,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Theme.colors.white,
  },
  clusterText: {
    color: Theme.colors.white,
    fontSize: Theme.fonts.fontSize.caption,
    fontFamily: Theme.fonts.fontFamily.semibold,
  },
};

export default HuaweiMap;
