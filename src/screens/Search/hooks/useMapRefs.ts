import { useRef, useEffect } from 'react';

type UseMapRefsParams = {
  userLocation: { latitude: number; longitude: number } | null;
};

export function useMapRefs({ userLocation }: UseMapRefsParams) {
  const superClusterRef = useRef(null);
  const currentRegionRef = useRef<any>(null);
  const previousRegionRef = useRef<any>(null);
  const regionChangeTimerRef = useRef<NodeJS.Timeout | null>(null);
  const adjustmentTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastAdjustedEventIdRef = useRef<number | null>(null);
  const isAdjustingRef = useRef(false);
  const initialAnimationCompleteRef = useRef(false);
  const isMarkerPressRef = useRef(false);
  // Always-current snapshot of visibleEvents — used inside timer callbacks where the closure may be stale
  const visibleEventsRef = useRef<number[]>([]);
  // Always-current snapshot of filteredEventIds — used in handleRegionChangeGeneric to limit
  // the event pool to category-filtered events when a marker press triggered the call.
  const filteredEventIdsRef = useRef<number[] | undefined>(undefined);
  const justPressedMarkerRef = useRef(false);
  const isMountedRef = useRef(true);
  const swipeCheckIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const swipeCheckCleanupTimerRef = useRef<NodeJS.Timeout | null>(null);
  const miscTimersRef = useRef<NodeJS.Timeout[]>([]);
  const isAnimatingRef = useRef(false); // Prevents concurrent animateToRegion calls
  const isClusterExpandingRef = useRef(false); // Prevents selection clear during cluster expansion
  const clusterRenderCountRef = useRef(0); // DEBUG: Track cluster renders per region change
  const lastRegionChangeTimeRef = useRef(0); // DEBUG: Track when region last changed
  const justOpenedCarouselRef = useRef(false); // Prevents recalculation right after opening carousel
  const justAdjustedMapRef = useRef(false); // Prevents recalculation right after map adjustment
  const lastMarkerPressTimeRef = useRef(0); // Track last marker press time for debouncing
  const clusterEventIdsRef = useRef<number[]>([]); // Track events from pressed cluster to preserve them
  const lastTappedClusterCoordRef = useRef<{ latitude: number; longitude: number } | null>(null); // Centroid of the most recently tapped supercluster

  // Initialize currentRegionRef when userLocation loads.
  // Only write if no full region (with deltas) has been set yet — once onRegionChangeComplete
  // has fired we have a proper region with latitudeDelta/longitudeDelta and we must not
  // overwrite it with a delta-less {lat, lng} seed (which would break the mapKey nudge guard
  // and wipe the filter region on every screen unfreeze).
  useEffect(() => {
    if (userLocation && !currentRegionRef.current?.latitudeDelta) {
      currentRegionRef.current = userLocation;
    }
  }, [userLocation]);

  // Cleanup all timers on unmount to prevent IllegalStateException on Android
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (regionChangeTimerRef.current) clearTimeout(regionChangeTimerRef.current);
      if (adjustmentTimerRef.current) clearTimeout(adjustmentTimerRef.current);
      if (swipeCheckIntervalRef.current) clearInterval(swipeCheckIntervalRef.current);
      if (swipeCheckCleanupTimerRef.current) clearTimeout(swipeCheckCleanupTimerRef.current);
      miscTimersRef.current.forEach((timer) => clearTimeout(timer));
      miscTimersRef.current = [];
    };
  }, []);

  return {
    superClusterRef,
    currentRegionRef,
    previousRegionRef,
    regionChangeTimerRef,
    adjustmentTimerRef,
    lastAdjustedEventIdRef,
    isAdjustingRef,
    initialAnimationCompleteRef,
    isMarkerPressRef,
    visibleEventsRef,
    filteredEventIdsRef,
    justPressedMarkerRef,
    isMountedRef,
    swipeCheckIntervalRef,
    swipeCheckCleanupTimerRef,
    miscTimersRef,
    isAnimatingRef,
    isClusterExpandingRef,
    clusterRenderCountRef,
    lastRegionChangeTimeRef,
    justOpenedCarouselRef,
    justAdjustedMapRef,
    lastMarkerPressTimeRef,
    clusterEventIdsRef,
    lastTappedClusterCoordRef,
  };
}
