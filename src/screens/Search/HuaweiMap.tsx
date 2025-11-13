import React, { forwardRef, useState } from 'react';
import { NativeSyntheticEvent } from 'react-native';
import HMSMap, { HMSMarker, MapTypes } from '@hmscore/react-native-hms-map';

import { useEventStore } from '@store';

import { GREECE_COORDS } from '../../constants/search';

type HuaweiMapProps = {
  userLocation: { latitude: number; longitude: number } | null;
  selectedEventId: number;
  handleRegionChange: (latitude: number, longitude: number, latitudeDelta: number, longitudeDelta: number) => void;
  onMarkerPress: (eventId: number, venueId: number) => void;
  onMapReady?: () => void;
};

const zoomLevelToDelta = (zoom: number) => {
  const delta = 360 / Math.pow(2, zoom);
  return {
    latitudeDelta: Math.max(0.01, delta),
    longitudeDelta: Math.max(0.01, delta),
  };
};

const HuaweiMap = forwardRef<HMSMap | null, HuaweiMapProps>((props, ref) => {
  const { venues, events } = useEventStore();
  const { selectedEventId, onMarkerPress, handleRegionChange, userLocation, onMapReady } = props;
  const [mapClustering, setMapClustering] = useState(true);

  const onCameraIdle = async (e: NativeSyntheticEvent) => {
    const zoom = e?.nativeEvent?.zoom;
    setMapClustering(zoom < 10);
    const { target } = e?.nativeEvent;
    const { latitudeDelta, longitudeDelta } = zoomLevelToDelta(zoom);
    handleRegionChange(target.latitude, target.longitude, latitudeDelta, longitudeDelta);
  };

  return (
    <HMSMap
      ref={ref}
      useAnimation
      mapType={MapTypes.NORMAL}
      camera={{ target: { ...(userLocation || GREECE_COORDS) }, zoom: 11 }}
      markerClustering={true}
      zoomControlsEnabled={true}
      onCameraIdle={onCameraIdle}
      onMapReady={onMapReady}
      markerClusterTextColor={mapClustering ? -1 : undefined}
      markerClusterColor={mapClustering ? -9551617 : undefined}
    >
      {events.ids.map((eventId: number, index) => {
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
              onClick={() => onMarkerPress(eventId, venueId)}
              clickable
              defaultActionOnClick={false}
            />
          );
        });
      })}
      {userLocation && <HMSMarker coordinate={userLocation} icon={{ uri: 'user_marker' }} />}
    </HMSMap>
  );
});

export default HuaweiMap;
