import React from 'react';

import { useEventPage } from './components/useEventPage';
import { useIsCinemaEvent } from './Cinema/useIsCinemaEvent';

import EventView from './Event/EventView';
import CinemaView from './Cinema/CinemaView';
import ArtistView from './Artist/ArtistView';
import VenueView from './Venue/VenueView';
import EventDetailsError from './components/EventDetailsError';

export type EventDetailsParams = {
  /** Opens the artist view. Without it, the selected event group (store) is shown. */
  artistNodeId?: number;
  /** Opens the venue view (code for /_api/venues/{code}). */
  venueCode?: string;
  /**
   * Set by deeplinks / universal links (navigation/linking.js): /tickets/{category}/{eventGroupId}/
   * is resolved to its event group code via /_api/playdetails/getcode.
   */
  category?: string;
  eventGroupId?: string;
};

/**
 * Stack `getId` for EventDetails: a deeplink to another event pushes a new screen instead of
 * replacing the params of the one already open (so back returns to the previous event).
 * Entries without `eventGroupId` (cards, artist, venue) keep the default behaviour.
 */
export const getEventDetailsId = ({ params }: { params?: EventDetailsParams }) => params?.eventGroupId;

/** Movies (isMovie) get the cinema layout (and skeleton); everything else the regular event layout. */
const EventGroupView = () => {
  const event = useEventPage();
  const isCinemaEvent = useIsCinemaEvent();

  // While loading, isMovie isn't known yet: guess from the events list so cinema events get the
  // cinema skeleton. Once loaded, isMovie decides.
  const showCinema = event.loading ? isCinemaEvent : !!event.content?.isMovie;

  if (event.error && !event.loading) {
    return <EventDetailsError onRetry={event.retry} />;
  }

  if (showCinema) {
    return <CinemaView event={event} />;
  }
  return <EventView event={event} />;
};

/**
 * Single entry point for every details page. Picks one view; each view owns its data,
 * layout and actions and is built from the components in ./shared.
 */
const EventDetailsScreen = ({ route }: { route: { params?: EventDetailsParams } }) => {
  const artistNodeId = route?.params?.artistNodeId;
  const venueCode = route?.params?.venueCode;

  if (artistNodeId) {
    return <ArtistView artistNodeId={artistNodeId} />;
  }
  if (venueCode) {
    return <VenueView venueCode={venueCode} />;
  }
  return <EventGroupView />;
};

export default EventDetailsScreen;
