import { useEffect, useState } from 'react';

import { useUserStore } from '@store';
import {
  mapArtist,
  mapArtistEventGroups,
  mapArtistMedia,
  MappedArtist,
  MappedArtistEventGroup,
} from '../../../mappings/getArtistDetails';
import type { MappedEventMedia } from '../../../types/eventDetails';
import { fetchArtistDetails } from '@api';
import { fetchArtistEventGroups, fetchArtistMedia } from '../../../api/artist';

const useArtistDetailsData = (nodeId: number | null) => {
  const { selectedLanguage, selectedCountry } = useUserStore();
  const culture = `${selectedLanguage?.code ?? 'el'}-${selectedCountry ?? 'GR'}`;

  const [loading, setLoading] = useState(false);
  const [artist, setArtist] = useState<MappedArtist | null>(null);
  const [eventGroups, setEventGroups] = useState<MappedArtistEventGroup[]>([]);
  const [media, setMedia] = useState<MappedEventMedia | null>(null);
  // Same as useEventDetailsData: loading until the current nodeId has been requested,
  // so the first render doesn't show an empty artist.
  const [requestedNodeId, setRequestedNodeId] = useState<number | null>(null);
  const awaitingRequest = !!nodeId && requestedNodeId !== nodeId;

  useEffect(() => {
    if (!nodeId) return;
    setRequestedNodeId(nodeId);
    setLoading(true);
    Promise.all([fetchArtistDetails(nodeId, culture), fetchArtistEventGroups(nodeId, culture)])
      .then(([rawArtist, rawGroups]) => {
        setArtist(mapArtist(rawArtist));
        setEventGroups(mapArtistEventGroups(rawGroups));
      })
      .finally(() => setLoading(false));

    // Media is optional — fetched separately so a failure doesn't break the page.
    setMedia(null);
    fetchArtistMedia(nodeId, culture)
      .then((raw) => setMedia(mapArtistMedia(raw)))
      .catch(() => setMedia(null));
  }, [nodeId]);

  return { loading: awaitingRequest || loading, artist, eventGroups, media };
};

export default useArtistDetailsData;
