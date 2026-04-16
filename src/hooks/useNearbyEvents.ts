import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { check, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { useFocusEffect } from '@react-navigation/native';

import { useEventStore } from '@store';

const INITIAL_RADIUS_KM = 5;
const MAX_RADIUS_KM = 30;
const RADIUS_INCREMENT_KM = 5;
const MIN_EVENTS = 2;
const MAX_EVENTS = 30;

type NearbyEvent = {
  eventId: number;
  distance: number;
  venueId: number;
  venueName: string;
  latitude: number;
  longitude: number;
};

type UseNearbyEventsReturn = {
  nearbyEvents: NearbyEvent[];
  loading: boolean;
  error: string | null;
  hasLocationPermission: boolean | null;
  requestPermission: () => Promise<void>;
  refetch: () => void;
  requestingPermission: boolean;
};

const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in km
  const toRad = (value: number) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Stop retrying once the user has denied the GPS/location precision dialog
let locationServicesDenied = false;
// Prevent concurrent getCurrentPosition calls (useFocusEffect fires multiple times)
let locationRequestInFlight = false;

export const useNearbyEvents = (): UseNearbyEventsReturn => {
  const [nearbyEvents, setNearbyEvents] = useState<NearbyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [shouldFetch, setShouldFetch] = useState(0);
  const [requestingPermission, setRequestingPermission] = useState(false);

  const events = useEventStore((state) => state.events);
  const venues = useEventStore((state) => state.venues);

  // Check location permission
  const checkPermission = async (): Promise<boolean> => {
    const permission =
      Platform.OS === 'ios' ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

    const result = await check(permission);
    const granted = result === RESULTS.GRANTED;
    setHasLocationPermission(granted);
    return granted;
  };

  // Request location permission
  const requestPermission = async (): Promise<void> => {
    // Claim the lock immediately so AppState/focus events during the permission flow don't sneak in
    locationRequestInFlight = true;
    setRequestingPermission(true);
    const { requestLocationPermission } = require('../helpers/permissions');
    return new Promise((resolve) => {
      requestLocationPermission(
        async () => {
          locationServicesDenied = false;
          setHasLocationPermission(true);
          await getUserLocation();
          setRequestingPermission(false);
          resolve();
        },
        () => {
          locationRequestInFlight = false;
          setHasLocationPermission(false);
          setRequestingPermission(false);
          resolve();
        },
        true,
      );
    });
  };

  // Get user location
  const getUserLocation = async (): Promise<void> => {
    console.log(`[NearbyEvents] getUserLocation — denied=${locationServicesDenied}`);
    locationRequestInFlight = true;
    setLoading(true);
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          locationRequestInFlight = false;
          const location = {
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
          };
          setUserLocation(location);
          setError(null);
        },
        (err) => {
          locationRequestInFlight = false;
          if (err.code === 2) {
            locationServicesDenied = true;
            setHasLocationPermission(false);
          } else {
            setError('Unable to get your location');
          }
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } catch (err) {
      console.error('Error getting location:', err);
      setError('Unable to get your location');
      setLoading(false);
    }
  };

  // Find nearby events with incremental radius search
  const findNearbyEvents = (location: { latitude: number; longitude: number }): NearbyEvent[] => {
    const eventsById = events.byId as any;
    const venuesById = venues.byId as any;

    let currentRadius = INITIAL_RADIUS_KM;
    let foundEvents: NearbyEvent[] = [];

    // Incrementally widen search radius until we have enough events or hit max radius
    while (foundEvents.length < MIN_EVENTS && currentRadius <= MAX_RADIUS_KM) {
      // Map events to their venues with distances
      const eventsWithDistance = events.ids
        .flatMap((eventId: any) => {
          const event = eventsById[eventId];
          if (!event) {
            return [];
          }

          return event.venueIds
            .map((venueId: number) => {
              if (!venueId) {
                return null;
              }

              const venue = venuesById[venueId];
              if (!venue) {
                return null;
              }

              if (!venue.latitude || !venue.longitude) {
                return null;
              }

              const distance = haversineDistance(location.latitude, location.longitude, venue.latitude, venue.longitude);
              return {
                eventId: Number(eventId),
                distance,
                venueId: venue.id,
                venueName: venue.name,
                latitude: venue.latitude,
                longitude: venue.longitude,
              };
            })
            .filter((item: any): item is NearbyEvent => item !== null);
        });
      // Filter by current radius
      const eventsInRadius = eventsWithDistance.filter((event) => event.distance <= currentRadius);

      // Deduplicate: keep only the closest venue for each event
      const eventMap = new Map<number, NearbyEvent>();
      for (const event of eventsInRadius) {
        const existing = eventMap.get(event.eventId);
        if (!existing || event.distance < existing.distance) {
          eventMap.set(event.eventId, event);
        }
      }
      foundEvents = Array.from(eventMap.values());

      // If we don't have enough events, increase radius
      if (foundEvents.length < MIN_EVENTS) {
        currentRadius += RADIUS_INCREMENT_KM;
      }
    }

    // Sort by distance and limit to MAX_EVENTS
    return foundEvents.sort((a, b) => a.distance - b.distance).slice(0, MAX_EVENTS);
  };

  // Fetch nearby events when location is available
  useEffect(() => {
    if (userLocation) {
      setLoading(true);
      const events = findNearbyEvents(userLocation);
      setNearbyEvents(events);
      setLoading(false);
    }
  }, [userLocation, shouldFetch, events.ids, venues.ids]);

  // Function to fetch and update location if changed
  const updateLocationIfChanged = useCallback(async () => {
    console.log(`[NearbyEvents] updateLocationIfChanged — denied=${locationServicesDenied}, inFlight=${locationRequestInFlight}`);
    if (locationServicesDenied) {
      console.log('[NearbyEvents] skipping — locationServicesDenied');
      return;
    }
    if (locationRequestInFlight) {
      console.log('[NearbyEvents] skipping — inFlight');
      return;
    }
    locationRequestInFlight = true;
    const granted = await checkPermission();
    console.log(`[NearbyEvents] permission=${granted}`);
    if (granted) {
      console.log('[NearbyEvents] calling getCurrentPosition');
      Geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
          };

          // Only update if location changed (check with small threshold for GPS drift)
          const locationChanged =
            !userLocation ||
            Math.abs(userLocation.latitude - newLocation.latitude) > 0.0001 ||
            Math.abs(userLocation.longitude - newLocation.longitude) > 0.0001;

          locationRequestInFlight = false;
          if (locationChanged) {
            setUserLocation(newLocation);
            setError(null);
          } else {
            console.log('[NearbyEvents] Location unchanged, skipping recalculation');
            setLoading(false);
          }
        },
        (err) => {
          console.log(`[NearbyEvents] getCurrentPosition error code=${err.code}, denied=${locationServicesDenied}`);
          locationRequestInFlight = false;
          if (err.code === 2) {
            locationServicesDenied = true;
            setHasLocationPermission(false);
          } else {
            setError('Unable to get your location');
          }
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } else {
      locationRequestInFlight = false;
      setLoading(false);
    }
  }, [userLocation]);

  // Check location when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      console.log('[NearbyEvents] screen focused');
      updateLocationIfChanged();
    }, [updateLocationIfChanged]),
  );

  // Check location when app comes to foreground
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        console.log('[NearbyEvents] App came to foreground, checking location');
        updateLocationIfChanged();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [updateLocationIfChanged]);

  const refetch = () => {
    setShouldFetch((prev) => prev + 1);
  };

  return {
    nearbyEvents,
    loading,
    error,
    hasLocationPermission,
    requestPermission,
    refetch,
    requestingPermission,
  };
};
