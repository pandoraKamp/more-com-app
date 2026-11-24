import React from 'react';

import { useEventPage } from './components/useEventPage';
import { useIsCinemaEvent } from './Cinema/useIsCinemaEvent';

import EventView from './Event/EventView';
import CinemaView from './Cinema/CinemaView';
import ArtistView from './Artist/ArtistView';
import VenueView from './Venue/VenueView';

export type EventDetailsParams = {
  /** Opens the artist view. Without it, the selected event group (store) is shown. */
  artistNodeId?: number;
  /** Opens the venue view (code for /_api/venues/{code}). */
  venueCode?: string;
};

/** Movies (isMovie) get the cinema layout (and skeleton); everything else the regular event layout. */
const EventGroupView = () => {
  const event = useEventPage();
  const isCinemaEvent = useIsCinemaEvent();

  // While loading, isMovie isn't known yet: guess from the events list so cinema events get the
  // cinema skeleton. Once loaded, isMovie decides.
  const showCinema = event.loading ? isCinemaEvent : !!event.content?.isMovie;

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
