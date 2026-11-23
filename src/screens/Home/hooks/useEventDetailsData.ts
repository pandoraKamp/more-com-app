import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';

import { useEventStore, useEventDetailsStore } from '@store';
import { fetchEventContent, fetchEventDates, fetchEventMedia, fetchEventProducers } from '@api';
import {
  mapEventArtists,
  mapEventContent,
  mapEventCoordinates,
  mapEventDates,
  mapEventMedia,
  mapEventOrganizers,

} from '../../../mappings/getEventDetails';

type Options = {
  /** When false, nothing is fetched (e.g. an artist pushed on top of an event). */
  enabled?: boolean;
};

const useEventDetailsData = ({ enabled = true }: Options = {}) => {
  const { selectedEventGroupCode: eventGroupCode } = useEventStore();
  const {
    setContent,
    setDates,
    setMedia,
    setOrganizers,
    setArtists,
    setVenueLongitude,
    setVenueLatitude,
    content: mappedContent,
  } = useEventDetailsStore();

  const { mutate: loadMedia, isPending: mediaLoading } = useMutation({
    mutationFn: (nodeAliasPath: string) => fetchEventMedia(nodeAliasPath),
    onSuccess: (raw) => setMedia(mapEventMedia(raw)),
  });

  const { mutate: loadContent, isPending: contentLoading } = useMutation({
    mutationFn: () => fetchEventContent(eventGroupCode!),
    onSuccess: (raw) => {
      const mapped = mapEventContent(raw);
      setContent(mapped);
      setArtists(mapEventArtists(raw.artists));
      const { latitude, longitude } = mapEventCoordinates(raw);
      setVenueLongitude(longitude);
      setVenueLatitude(latitude);
      if (mapped.nodeAliasPath) loadMedia(mapped.nodeAliasPath);
    },
  });

  const { mutate: loadDates, isPending: datesLoading } = useMutation({
    mutationFn: () => fetchEventDates(eventGroupCode!),
    onSuccess: (raw) => setDates(mapEventDates(raw)),
  });

  const { mutate: loadProducers, isPending: producersLoading } = useMutation({
    mutationFn: () => fetchEventProducers(eventGroupCode!),
    onSuccess: (raw) => setOrganizers(mapEventOrganizers(raw)),
  });

  // The fetch starts in an effect, so the first render after mount (or after the code
  // changes) isn't pending yet and would show null/previous-event data. Track which code
  // has been requested and treat anything else as loading.
  const [requestedCode, setRequestedCode] = useState<string | null>(null);
  const awaitingRequest = enabled && !!eventGroupCode && requestedCode !== eventGroupCode;

  useEffect(() => {
    if (!enabled || !eventGroupCode) return;
    setRequestedCode(eventGroupCode);
    loadContent();
    loadDates();
    loadProducers();
  }, [eventGroupCode, enabled]);

  return {
    loading: awaitingRequest || contentLoading || datesLoading || mediaLoading || producersLoading,
    mappedContent,
  };
};

export default useEventDetailsData;
