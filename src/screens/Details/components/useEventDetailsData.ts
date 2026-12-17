import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useIsFocused, useRoute, type RouteProp } from '@react-navigation/native';

import { useEventStore, useEventDetailsStore } from '@store';
import { fetchEventCode, fetchEventContent, fetchEventDates, fetchEventMedia, fetchEventProducers } from '@api';
import {
  mapEventArtists,
  mapEventContent,
  mapEventCoordinates,
  mapEventDates,
  mapEventMedia,
  mapEventOrganizers,
} from '../../../mappings/getEventDetails';
import { useOwnEventGroupCode } from './useOwnEventGroupCode';
import type { EventDetailsParams } from '../EventDetailsScreen';
import type { MappedEventContent } from '../../../types/eventDetails';
import { getDeeplinkEventPath, stripLocale } from '../../../utils/eventUrlHelpers';
import { useEntryUrlPath } from './useEntryUrlPath';

const useEventDetailsData = () => {
  const params = useRoute<RouteProp<{ details: EventDetailsParams | undefined }, 'details'>>().params;
  const deeplinkPath = getDeeplinkEventPath(params?.category, params?.eventGroupId);
  // Every entry point sets currentUrl (the event's redirectUrl) before navigating.
  const entryPath = useEntryUrlPath();
  const [openedWithCode] = useState(() => !!useEventStore.getState().selectedEventGroupCode);
  /** This event's page path: shared as its link. */
  const eventPath = deeplinkPath ?? entryPath;
  // getcode only when there's no selected event group: deeplinks / universal links (linking.js clears
  // the code, but they can also land on an already-open screen with new params) and URL-only entries.
  const lookupPath = deeplinkPath ?? (openedWithCode ? null : entryPath);
  const eventUrl = lookupPath ? stripLocale(lookupPath) : undefined;
  const { selectedEventGroupCode } = useEventStore();
  // Restores this screen's event group when it regains focus (e.g. back from another pushed event)
  const { ownCode, claimCode } = useOwnEventGroupCode(eventUrl);
  // Opened by URL slug: the store's code belongs to a previous screen until the slug is resolved.
  const eventGroupCode = eventUrl && !ownCode ? null : selectedEventGroupCode;
  const isFocused = useIsFocused();
  /** The content this screen last loaded, to notice when the shared store holds someone else's. */
  const ownContent = useRef<MappedEventContent | null>(null);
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

  const {
    mutate: loadCode,
    isPending: codeLoading,
    isError: codeError,
  } = useMutation({
    mutationFn: async (url: string) => {
      const { code } = await fetchEventCode(url);
      if (!code) throw new Error(`No event group code for ${url}`);
      return code;
    },
    onSuccess: claimCode,
  });

  // No event group of our own yet (deeplink / URL-only entry): resolve it from the URL first.
  const [requestedUrl, setRequestedUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!eventUrl || ownCode || requestedUrl === eventUrl) return;
    setRequestedUrl(eventUrl);
    loadCode(eventUrl);
  }, [eventUrl, ownCode, requestedUrl, loadCode]);

  const { mutate: loadMedia, isPending: mediaLoading } = useMutation({
    mutationFn: (nodeAliasPath: string) => fetchEventMedia(nodeAliasPath),
    onSuccess: (raw) => setMedia(mapEventMedia(raw)),
  });

  const {
    mutate: loadContent,
    isPending: contentLoading,
    isError: contentError,
  } = useMutation({
    mutationFn: () => fetchEventContent(eventGroupCode!),
    onSuccess: (raw) => {
      const mapped = mapEventContent(raw);
      ownContent.current = mapped;
      setContent(mapped);
      setArtists(mapEventArtists(raw.artists));
      const { latitude, longitude } = mapEventCoordinates(raw);
      setVenueLongitude(longitude);
      setVenueLatitude(latitude);
      if (mapped.nodeAliasPath) loadMedia(mapped.nodeAliasPath);
    },
  });

  // An event with no available dates (or organizers) can fail or answer with a non-list: store an
  // empty list then, never leave the previous event's (the buy button and booking read the store).
  const { mutate: loadDates, isPending: datesLoading } = useMutation({
    mutationFn: () => fetchEventDates(eventGroupCode!),
    onSuccess: (raw) => setDates(Array.isArray(raw) ? mapEventDates(raw) : []),
    onError: () => setDates([]),
  });

  const { mutate: loadProducers, isPending: producersLoading } = useMutation({
    mutationFn: () => fetchEventProducers(eventGroupCode!),
    onSuccess: (raw) => setOrganizers(Array.isArray(raw) ? mapEventOrganizers(raw) : []),
    onError: () => setOrganizers([]),
  });

  // The fetch starts in an effect, so the first render after mount (or after the code
  // changes) isn't pending yet and would show null/previous-event data. Track which code
  // has been requested and treat anything else as loading.
  const [requestedCode, setRequestedCode] = useState<string | null>(null);
  const awaitingRequest = !!eventGroupCode && requestedCode !== eventGroupCode;
  // Same for the code lookup: not pending yet on the render before its effect fires.
  const awaitingCode = !!eventUrl && !ownCode && (requestedUrl !== eventUrl || codeLoading);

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
    // The store still holds the previous event's dates and organizers until these requests answer
    setDates([]);
    setOrganizers([]);
    loadContent();
    loadDates();
    loadProducers();
  }, [eventGroupCode, isFocused, requestedCode, loadContent, loadDates, loadProducers, setDates, setOrganizers]);

  // Something else replaced the shared store's data while we were covered without changing the
  // event group code (e.g. a venue page's tickets button put its own dates there): reload ours.
  useEffect(() => {
    if (!isFocused || !ownContent.current) return;
    if (useEventDetailsStore.getState().content !== ownContent.current) setRequestedCode(null);
  }, [isFocused]);

  // Retrying clears the requested markers, so the effects above fire again for whatever failed.
  const retry = useCallback(() => {
    setRequestedUrl(null);
    setRequestedCode(null);
  }, []);

  return {
    /** This event's page path (deeplink or the caller's currentUrl), e.g. /gr-el/tickets/theater/<slug>/. */
    eventPath,
    /** The code lookup or the event content failed: nothing to show. */
    error: (codeError && !ownCode) || contentError,
    retry,
    loading: awaitingCode || awaitingRequest || contentLoading || datesLoading || mediaLoading || producersLoading,
    mappedContent,
  };
};

export default useEventDetailsData;
