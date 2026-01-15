import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { check, PERMISSIONS, RESULTS } from 'react-native-permissions';
import { useEventStore } from '@store';
import { useFocusEffect } from '@react-navigation/native';

const INITIAL_RADIUS_KM = 5;
const MAX_RADIUS_KM = 30;
const RADIUS_INCREMENT_KM = 5;
const MIN_EVENTS = 1;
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
};

const haversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth's radius in km
  const toRad = (value: number) => (value * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const useNearbyEvents = (): UseNearbyEventsReturn => {
  const [nearbyEvents, setNearbyEvents] = useState<NearbyEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [shouldFetch, setShouldFetch] = useState(0);

  const events = useEventStore((state) => state.events);
  const venues = useEventStore((state) => state.venues);

  // Check location permission
  const checkPermission = async (): Promise<boolean> => {
    const permission =
      Platform.OS === 'ios'
        ? PERMISSIONS.IOS.LOCATION_WHEN_IN_USE
        : PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION;

    const result = await check(permission);
    const granted = result === RESULTS.GRANTED;
    setHasLocationPermission(granted);
    return granted;
  };

  // Request location permission
  const requestPermission = async (): Promise<void> => {
    const { requestLocationPermission } = require('../helpers/permissions');
    return new Promise((resolve) => {
      requestLocationPermission(
        async () => {
          setHasLocationPermission(true);
          await getUserLocation();
          resolve();
        },
        () => {
          setHasLocationPermission(false);
          resolve();
        },
        true,
      );
    });
  };

  // Get user location
  const getUserLocation = async (): Promise<void> => {
    try {
      Geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
          };
          setUserLocation(location);
          setError(null);
        },
        (err) => {
          console.error('Error getting location:', err);
          setError('Unable to get your location');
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
  const findNearbyEvents = (
    location: { latitude: number; longitude: number },
  ): NearbyEvent[] => {
    const eventsById = events.byId as any;
    const venuesById = venues.byId as any;

    console.log('[NearbyEvents] Starting search with location:', location);
    console.log('[NearbyEvents] Total events:', events.ids.length);
    console.log('[NearbyEvents] Total venues:', venues.ids.length);

    let currentRadius = INITIAL_RADIUS_KM;
    let foundEvents: NearbyEvent[] = [];

    // Incrementally widen search radius until we have enough events or hit max radius
    while (foundEvents.length < MIN_EVENTS && currentRadius <= MAX_RADIUS_KM) {
      console.log('[NearbyEvents] Searching with radius:', currentRadius, 'km');

      // Map events to their venues with distances
      const eventsWithDistance = events.ids
        .map((eventId: any) => {
          const event = eventsById[eventId];
          if (!event) {
            console.log('[NearbyEvents] Event not found:', eventId);
            return null;
          }

          // Get venue ID from the event - it should be in event.venueId
          const venueId = event.venueId;
          if (!venueId) {
            console.log('[NearbyEvents] Event has no venueId:', eventId, event);
            return null;
          }

          const venue = venuesById[venueId];
          if (!venue) {
            console.log('[NearbyEvents] Venue not found:', venueId);
            return null;
          }

          if (!venue.latitude || !venue.longitude) {
            console.log('[NearbyEvents] Venue missing coordinates:', venueId, venue);
            return null;
          }

          const distance = haversineDistance(
            location.latitude,
            location.longitude,
            venue.latitude,
            venue.longitude,
          );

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

      console.log('[NearbyEvents] Events with valid venues:', eventsWithDistance.length);

      // Filter by current radius
      foundEvents = eventsWithDistance.filter((event: any) => event.distance <= currentRadius);
      console.log('[NearbyEvents] Events within', currentRadius, 'km:', foundEvents.length);

      // If we don't have enough events, increase radius
      if (foundEvents.length < MIN_EVENTS) {
        currentRadius += RADIUS_INCREMENT_KM;
      }
    }

    console.log('[NearbyEvents] Final result:', foundEvents.length, 'events');

    // Sort by distance and limit to MAX_EVENTS
    return foundEvents
      .sort((a, b) => a.distance - b.distance)
      .slice(0, MAX_EVENTS);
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
    const granted = await checkPermission();
    if (granted) {
      Geolocation.getCurrentPosition(
        (position) => {
          const newLocation = {
            latitude: Number(position.coords.latitude),
            longitude: Number(position.coords.longitude),
          };

          // Only update if location changed (check with small threshold for GPS drift)
          const locationChanged = !userLocation ||
            Math.abs(userLocation.latitude - newLocation.latitude) > 0.0001 ||
            Math.abs(userLocation.longitude - newLocation.longitude) > 0.0001;

          if (locationChanged) {
            console.log('[NearbyEvents] Location changed:', newLocation);
            setUserLocation(newLocation);
            setError(null);
          } else {
            console.log('[NearbyEvents] Location unchanged, skipping recalculation');
          }
        },
        (err) => {
          console.error('Error getting location:', err);
          setError('Unable to get your location');
          setLoading(false);
        },
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
      );
    } else {
      setLoading(false);
    }
  }, [userLocation]);

  // Check location when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      updateLocationIfChanged();
    }, [updateLocationIfChanged])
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
  };
};
