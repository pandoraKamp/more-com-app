import { useEffect, useState } from 'react';

import { useUserStore } from '@store';
import { fetchVenueDetails } from '../../../api/venue';
import { mapVenue, MappedVenue } from '../../../mappings/getVenueDetails';

const useVenueDetailsData = (venueCode: string) => {
  const { selectedLanguage, selectedCountry } = useUserStore();
  const country = selectedCountry ?? 'GR';
  const lang = selectedLanguage?.code ?? 'el';

  const [loading, setLoading] = useState(false);
  const [venue, setVenue] = useState<MappedVenue | null>(null);
  // Loading until the current code has been requested, so the first render doesn't show an empty venue.
  const [requestedCode, setRequestedCode] = useState<string | null>(null);
  const awaitingRequest = requestedCode !== venueCode;

  useEffect(() => {
    setRequestedCode(venueCode);
    setLoading(true);
    fetchVenueDetails(venueCode, country, lang)
      .then((raw) => setVenue(mapVenue(raw)))
      .catch(() => setVenue(null))
      .finally(() => setLoading(false));
  }, [venueCode]);

  return { loading: awaitingRequest || loading, venue };
};

export default useVenueDetailsData;
