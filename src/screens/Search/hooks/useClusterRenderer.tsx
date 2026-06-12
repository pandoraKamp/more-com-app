import React from 'react';
import { Platform } from 'react-native';
import { Marker } from 'react-native-maps';
import ClusterMarker from '../ClusterMarker';
import { MapPoint } from './useMapPoints';

type ClusterRendererRefs = {
  superClusterRef: React.MutableRefObject<any>;
  clusterEventIdsRef: React.MutableRefObject<number[]>;
  currentRegionRef: React.MutableRefObject<any>;
  clusterRenderCountRef: React.MutableRefObject<number>;
};

type UseClusterRendererParams = {
  events: any;
  venues: any;
  points: MapPoint[];
  selectedEventId: number | null;
  selectedVenueId: number | null;
  onMarkerPress: (eventId: number, venueId?: number, clusterCoordinate?: { latitude: number; longitude: number }) => void;
  visibleEvents: number[];
  mapKey: number;
  refs: ClusterRendererRefs;
};

export function useClusterRenderer({
  events,
  venues,
  points,
  selectedEventId,
  selectedVenueId,
  onMarkerPress,
  visibleEvents,
  mapKey,
  refs,
}: UseClusterRendererParams) {
  const {
    superClusterRef,
    clusterEventIdsRef,
    currentRegionRef,
    clusterRenderCountRef,
  } = refs;

  const renderCluster = (cluster: any): React.ReactElement => {
    const { id, geometry, onPress, properties } = cluster;
    const pointCount = properties.point_count;
    const coordinate = {
      latitude: geometry.coordinates[1],
      longitude: geometry.coordinates[0],
    };

    // DEBUG: Log cluster rendering
    clusterRenderCountRef.current++;
    let leaves = [];
    try {
      if (superClusterRef.current) {
        // getLeaves may throw if the cluster is outdated; keep try/catch
        leaves = superClusterRef.current.getLeaves(id, Infinity) || [];
      }
    } catch (e) {
      leaves = [];
    }

    // helper: try to extract eventId and venueId from any likely shape
    const extractIdsFromFeature = (feature: any): { eventId: number | null; venueId: number | null } => {
      if (!feature) return { eventId: null, venueId: null };

      let eventId: number | null = null;
      let venueId: number | null = null;

      // PRIORITY 1: Parse identifier string first (most reliable for cluster leaves)
      // Identifier format: 'event-12345-venue-789'
      const ident = feature.properties?.identifier || feature.identifier;
      if (ident && typeof ident === 'string') {
        const eventMatch = ident.match(/event-(\d+)/);
        if (eventMatch) eventId = Number(eventMatch[1]);
        const venueMatch = ident.match(/venue-(\d+)/);
        if (venueMatch) venueId = Number(venueMatch[1]);
      }

      // PRIORITY 2: Check direct properties
      if (!eventId && feature.properties?.eventId) eventId = feature.properties.eventId;
      if (!venueId && feature.properties?.venueId) venueId = feature.properties.venueId;

      // PRIORITY 3: Check top-level properties
      if (!eventId && feature.eventId) eventId = feature.eventId;
      if (!venueId && feature.venueId) venueId = feature.venueId;

      // PRIORITY 4 (last resort): Try matching by coordinates
      // Only use if we still don't have IDs - be careful, multiple events can share coordinates
      if (!eventId && feature.geometry?.coordinates) {
        const [lng, lat] = feature.geometry.coordinates;
        const match = points.find(
          (p) => Math.abs(p.coordinates.latitude - lat) < 0.0001 && Math.abs(p.coordinates.longitude - lng) < 0.0001,
        );
        if (match) {
          eventId = match.eventId;
          if (!venueId) venueId = match.venueId;
        }
      }

      return { eventId, venueId };
    };

    // Try to get event id from leaves first, and collect all venue IDs for unique cluster key
    let leafEventId: number | null = null;
    let firstLeafVenueId: number | null = null;
    const leafVenueIds: number[] = [];
    const leafEventIds: number[] = []; // Collect ALL event IDs in the cluster
    if (leaves.length > 0) {
      for (let i = 0; i < leaves.length; i++) {
        const { eventId, venueId } = extractIdsFromFeature(leaves[i]);
        if (eventId && !leafEventId) {
          leafEventId = eventId;
          firstLeafVenueId = venueId;
        }
        // Collect all unique event IDs
        if (eventId && !leafEventIds.includes(eventId)) {
          leafEventIds.push(eventId);
        }
        if (venueId && !leafVenueIds.includes(venueId)) {
          leafVenueIds.push(venueId);
        }
      }
    }

    // If no eventId in leaves, try cluster.properties
    if (!leafEventId) {
      const { eventId } = extractIdsFromFeature({ properties, identifier: properties?.identifier });
      leafEventId = eventId;
    }

    // Last-resort: coordinate matching against points array (approx equality)
    if (!leafEventId && leaves.length > 0 === false) {
      // If there are no leaves, try to find a matching point by coordinate
      const match = points.find(
        (p) =>
          Math.abs(p.coordinates.latitude - coordinate.latitude) < 0.0001 &&
          Math.abs(p.coordinates.longitude - coordinate.longitude) < 0.0001,
      );
      if (match) leafEventId = match.eventId;
    }

    // Check if all leaves are at the same venue (same coordinates)
    // Supercluster stores coordinates in geometry.coordinates as [longitude, latitude]
    // Use a very small epsilon (~5 meters) to only group events at the exact same venue
    // Larger values incorrectly group nearby-but-distinct venues
    const SAME_VENUE_EPSILON = 0.0001;
    const firstLeafCoords = leaves[0]?.geometry?.coordinates;

    // Calculate max distance from first leaf for debugging
    let maxDistLng = 0;
    let maxDistLat = 0;
    leaves.forEach((leaf: any) => {
      const coords = leaf.geometry?.coordinates;
      if (coords && firstLeafCoords) {
        const distLng = Math.abs(coords[0] - firstLeafCoords[0]);
        const distLat = Math.abs(coords[1] - firstLeafCoords[1]);
        if (distLng > maxDistLng) maxDistLng = distLng;
        if (distLat > maxDistLat) maxDistLat = distLat;
      }
    });

    const allSameVenue =
      leaves.length > 0 &&
      firstLeafCoords &&
      leaves.every((leaf: any) => {
        const coords = leaf.geometry?.coordinates;
        if (!coords || !firstLeafCoords) return false;
        return (
          Math.abs(coords[0] - firstLeafCoords[0]) < SAME_VENUE_EPSILON &&
          Math.abs(coords[1] - firstLeafCoords[1]) < SAME_VENUE_EPSILON
        );
      });

    // Show cluster as selected if it contains the selected event
    // For multi-venue events, check venueId to avoid highlighting all clusters,
    // but allow selection when swiping carousel (selectedVenueId not part of this event)
    const isClusterSelected =
      selectedEventId !== null &&
      leaves.some((leaf: any) => {
        const { eventId, venueId } = extractIdsFromFeature(leaf);
        if (eventId !== selectedEventId) return false;

        const event = events?.byId[eventId];
        const isMultiVenue = event?.venueIds?.length > 1;

        if (!isMultiVenue) {
          // Single-venue event: always select
          return true;
        }

        // Multi-venue event: check if selectedVenueId is relevant to this event
        const eventVenueIds: number[] = event?.venueIds || [];
        const isSelectedVenuePartOfEvent = selectedVenueId !== null && eventVenueIds.includes(selectedVenueId);

        if (!isSelectedVenuePartOfEvent) {
          // selectedVenueId is null or not part of this event (carousel swipe scenario)
          // Select this cluster since it contains the event
          return true;
        }

        // selectedVenueId IS part of this event - only select if this cluster contains that venue
        return venueId === selectedVenueId;
      });

    const onClusterPress = () => {
      // If cluster can't expand further, treat it as a venue cluster
      if (leafEventId) {
        // Preserve all currently visible events AND the cluster's leaf events.
        // Without this, standalone markers visible alongside the cluster disappear when
        // handleRegionChangeGeneric runs after the animation and only finds cluster events.
        clusterEventIdsRef.current = [...new Set([...visibleEvents, ...leafEventIds])];
        // Pass cluster's center coordinate so map centers on cluster position, not event's venue
        onMarkerPress(leafEventId, firstLeafVenueId ?? undefined, coordinate);
        return;
      }
    };

    // Enable tracksViewChanges on Android to allow async image loading
    // The patch schedules 5 captures (200ms) when cluster mounts
    // Reduced from 10 to minimize flicker while still capturing images
    const shouldTrackCluster = Platform.OS === 'android';

    // For same-venue clusters, use selected event's image; otherwise use first leaf's image
    const clusterImageUrl = leafEventId != null ? events.byId?.[leafEventId]?.imageUrl : undefined;

    // Calculate zoom bucket to include in cluster key
    // This forces React to unmount old clusters when zoom changes significantly
    // Using 0.5 increments for finer granularity to prevent ghost clusters
    const currentZoom = currentRegionRef.current?.latitudeDelta
      ? Math.floor(Math.log2(360 / currentRegionRef.current.latitudeDelta) * 2) / 2
      : 10;

    const clusterKey = `cluster-${id}-z${currentZoom}-${mapKey}${isClusterSelected ? `-selected` : ''}`;

    return (
      <Marker
        key={clusterKey}
        coordinate={coordinate}
        onPress={onClusterPress}
        tracksViewChanges={shouldTrackCluster}
        flat={Platform.OS === 'android'}
        hitSlop={{ top: 20, left: 20, right: 20, bottom: 20 }}
      >
        <ClusterMarker pointCount={pointCount} selected={isClusterSelected} imageUrl={clusterImageUrl} />
      </Marker>
    );
  };

  return renderCluster;
}
