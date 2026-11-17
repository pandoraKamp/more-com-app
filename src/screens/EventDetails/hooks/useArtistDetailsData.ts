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

  useEffect(() => {
    if (!nodeId) return;
    setLoading(true);
    Promise.all([fetchArtistDetails(nodeId, culture), fetchArtistEventGroups(nodeId, culture)])
      .then(([rawArtist, rawGroups]) => {
        setArtist(mapArtist(rawArtist));
        setEventGroups(mapArtistEventGroups(rawGroups));
      })
      .finally(() => setLoading(false));
  }, [nodeId]);

  return { loading, artist, eventGroups };
};

export default useArtistDetailsData;
