import { useEffect, useState } from 'react';

import { useUserStore } from '@store';
import { mapArtist, mapArtistEventGroups, MappedArtist, MappedArtistEventGroup } from '../../../mappings/getArtistDetails';
import { fetchArtistDetails } from '@api';
import { fetchArtistEventGroups } from '../../../api/artist';


const useArtistDetailsData = (nodeId: number | null) => {
  const { selectedLanguage, selectedCountry } = useUserStore();
  const culture = `${selectedLanguage?.code ?? 'el'}-${selectedCountry ?? 'GR'}`;

  const [loading, setLoading] = useState(false);
  const [artist, setArtist] = useState<MappedArtist | null>(null);
  const [eventGroups, setEventGroups] = useState<MappedArtistEventGroup[]>([]);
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
  }, [nodeId]);

  return { loading: awaitingRequest || loading, artist, eventGroups };
};

export default useArtistDetailsData;
