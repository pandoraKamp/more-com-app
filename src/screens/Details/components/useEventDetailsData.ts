import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useIsFocused } from '@react-navigation/native';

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
import { useOwnEventGroupCode } from './useOwnEventGroupCode';

const useEventDetailsData = () => {
  const { selectedEventGroupCode: eventGroupCode } = useEventStore();
  // Restores this screen's event group when it regains focus (e.g. back from another pushed event)
  useOwnEventGroupCode();
  const isFocused = useIsFocused();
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
  const awaitingRequest = !!eventGroupCode && requestedCode !== eventGroupCode;

  useEffect(() => {
    if (!eventGroupCode) return;
    if (!isFocused) {
      // Another details screen pushed on top selected a different event group: the shared store
      // now holds its data, so refetch ours once we're back in front.
      if (requestedCode && requestedCode !== eventGroupCode) setRequestedCode(null);
      return;
    }
    if (requestedCode === eventGroupCode) return;
    setRequestedCode(eventGroupCode);
    loadContent();
    loadDates();
    loadProducers();
  }, [eventGroupCode, isFocused, requestedCode, loadContent, loadDates, loadProducers]);

  return {
    loading: awaitingRequest || contentLoading || datesLoading || mediaLoading || producersLoading,
    mappedContent,
  };
};

export default useEventDetailsData;
