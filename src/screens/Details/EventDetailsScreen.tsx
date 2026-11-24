import React from 'react';

import { useEventPage } from './components/useEventPage';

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

/** Movies with a trailer get the cinema layout; everything else the regular event layout. */
const EventGroupView = () => {
  const event = useEventPage();

  if (!event.loading && event.content?.isMovie && event.trailerUrl) {
    return <CinemaView event={{ ...event, trailerUrl: event.trailerUrl }} />;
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
