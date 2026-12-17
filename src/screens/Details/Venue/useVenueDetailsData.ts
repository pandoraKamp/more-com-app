import { useCallback, useEffect, useState } from 'react';

import FastImage from 'react-native-fast-image';

import { useEventDetailsStore, useUserStore } from '@store';
import { fetchVenueDetails, fetchVenueEvents } from '../../../api/venue';
import { mapVenue, mapVenueEventDates, MappedVenue } from '../../../mappings/getVenueDetails';
import type { MappedEventDate } from '../../../types/eventDetails';
import { loadLogo } from '../../../utils/logoBackground';

/**
 * Venue details for `selectedVenueCode`. The code is read once on mount: it's global, so a venue
 * opened later (pushed on top) would otherwise change this screen's venue.
 */
const useVenueDetailsData = () => {
  const [venueCode] = useState(() => useEventDetailsStore.getState().selectedVenueCode);
  const { selectedLanguage, selectedCountry } = useUserStore();
  const country = selectedCountry ?? 'GR';
  const lang = selectedLanguage?.code ?? 'el';

  const [loading, setLoading] = useState(false);
  const [venue, setVenue] = useState<MappedVenue | null>(null);
  /** Upcoming dates at the venue, in the booking flow's shape. Empty when there are none. */
  const [dates, setDates] = useState<MappedEventDate[]>([]);
  const [failed, setFailed] = useState(false);
  // Bumped by retry() to run the request again for the same code
  const [attempt, setAttempt] = useState(0);
  // Loading until the code has been requested, so the first render doesn't show an empty venue.
  const [requestedCode, setRequestedCode] = useState<string | null>(null);
  const awaitingRequest = !!venueCode && requestedCode !== venueCode;

  useEffect(() => {
    if (!venueCode) return;
    setRequestedCode(venueCode);
    setLoading(true);
    setFailed(false);
    // Dates load in parallel; they only add the tickets button, so a failure just means no button
    const eventsRequest = fetchVenueEvents(venueCode, country, lang).catch(() => []);
    fetchVenueDetails(venueCode, country, lang)
      .then(async (raw) => {
        const mapped = mapVenue(raw);
        // Start the banner download now, in parallel with the logo, so it's cached when the cover mounts
        if (mapped.bannerUrl) FastImage.preload([{ uri: mapped.bannerUrl }]);
        // Keep the skeleton until the white logo can draw at once (download + background check).
        // loadLogo never rejects, so a broken logo can't fail the page.
        const [rawDates] = await Promise.all([eventsRequest, mapped.logoUrl ? loadLogo(mapped.logoUrl) : null]);
        setDates(mapVenueEventDates(rawDates, mapped));
        setVenue(mapped);
      })
      .catch(() => {
        setVenue(null);
        setDates([]);
        setFailed(true);
      })
      .finally(() => setLoading(false));
  }, [venueCode, country, lang, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  return {
    loading: awaitingRequest || loading,
    /** The request failed, or there's no venue code to load: nothing to show. */
    error: failed || !venueCode,
    retry,
    venue,
    dates,
  };
};

export default useVenueDetailsData;
