import { useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';

import { useEventStore, useEventDetailsStore } from '@store';
import { fetchEventContent, fetchEventDates, fetchEventMedia, fetchEventProducers } from '@api';
import { mapEventContent, mapEventDates, mapEventMedia, mapEventOrganizers } from '../../../mappings/getEventDetails';

const useEventDetailsData = () => {
  const { selectedEventGroupCode: eventGroupCode } = useEventStore();
  const { setContent, setDates, setMedia, setOrganizers, content: mappedContent } = useEventDetailsStore();

  const { mutate: loadMedia, isPending: mediaLoading } = useMutation({
    mutationFn: (nodeAliasPath: string) => fetchEventMedia(nodeAliasPath),
    onSuccess: (raw) => setMedia(mapEventMedia(raw)),
  });

  const { mutate: loadContent, isPending: contentLoading } = useMutation({
    mutationFn: () => fetchEventContent(eventGroupCode!),
    onSuccess: (raw) => {
      const mapped = mapEventContent(raw);
      setContent(mapped);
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

  useEffect(() => {
    if (!eventGroupCode) return;
    loadContent();
    loadDates();
    loadProducers();
  }, [eventGroupCode]);

  return {
    loading: contentLoading || datesLoading || mediaLoading || producersLoading,
    mappedContent,
  };
};

export default useEventDetailsData;
