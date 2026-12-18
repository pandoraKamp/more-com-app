/**
 * Types for the event details APIs (api/eventDetails.ts).
 *
 * Raw interfaces mirror the API responses; Mapped* interfaces are the
 * UI-ready models produced by mappings/getEventDetails.ts.
 */

// ─── Content (playdetails/getvalue) ──────────────────────────────────────────────

export interface EventArtist {
  cmsNodeId: number;
  name: string;
  character: string;
  imageUrl: string;
  profileUrl: string;
}

export interface EventMovie {
  voteAverage: number | null;
  director: string;
  writer: string;
  /** Comma-separated, e.g. "Περιπέτεια, Δράση, Φαντασίας" */
  genres: string;
  year: string;
  rated: string;
  /** Minutes as a string; may be empty */
  duration: string;
  posterUrl: string;
}

export interface EventContent {
  banner: {
    playImage: string;
    alternateImage: string;
    facebookImage: string;
    metaSEO: string;
    visible: boolean;
    extraCssClass: string;
    extraCssTo: string;
  };
  header: {
    playTitle: string;
    category: string;
    playDate: string;
    playVenue: string;
    venueAddress: string;
    venueCity: string;
    venueMap: string;
    multipleVenues: boolean;
    venueLongitude: string;
    venueLatitude: string;
  };
  body: {
    description: string;
    descriptionVisible: boolean;
    additionalText: string;
    additionalTextVisible: boolean;
    originalContentExists: boolean;
    contentAutoTranslated: boolean;
  };
  cast: {
    contentText: string;
    contentTabText: string;
    containerVisible: boolean;
    contentVisible: boolean;
    contentTabVisible: boolean;
    visible: boolean;
  };
  fromPrice: {
    isVisible: boolean;
    startingPrice: string;
  };
  cancellationPolicy: {
    allowCancel: number;
    allowUpdate: number;
    cancellationsAllowed: boolean;
    reIssueAllowed: boolean;
  };
  organizers: {
    isVisible: boolean;
    producers: any[];
  };
  isMovie: boolean;
  /** Present for movies (isMovie) */
  movie?: EventMovie | null;
  artists?: EventArtist[];
  ticketsButtonText: string;
  isStreaming: boolean;
  playTitle2Text: string;
  documentType: string;
  nodeAliasPath: string;
}

export interface MappedEventContent {
  title: string;
  subtitle: string;
  isMovie: boolean;
  bannerUrl: string | null;
  description: string;
  additionalText: string;
  cast: string;
  fromPriceIsVisible: boolean;
  fromPrice: string | null;
  buyButtonLabel: string;
  isStreaming: boolean;
  allowCancel: boolean;
  allowUpdate: boolean;
  cancellationPolicy: number;
  nodeAliasPath: string;
  category: string;
  documentType: string;
  playDate: string;
  playVenue: string;
  venueCity: string;
  venueAddress: string;
  multipleVenues: boolean;
  venueLongitude: string;
  venueLatitude: string;
  /** Only for movies (isMovie) */
  movie: MappedMovie | null;
}

export interface MappedMovie {
  genres: string[];
  year: string | null;
  /** Minutes, when the movie data has it (otherwise use the dates' duration) */
  duration: number | null;
  /** Average vote out of 10; null when there are no votes yet */
  rating: number | null;
  director: string | null;
  writer: string | null;
  posterUrl: string | null;
}

export interface MappedEventArtist {
  nodeId: number;
  name: string;
  character: string | null;
  imageUrl: string | null;
  profileUrl: string | null;
}

// ─── Dates (playdetails/getevents) ───────────────────────────────────────────────

export interface EventDate {
  playTitle: string;
  eventId: string;
  eventCode: string;
  /** Separate date string if the API returns date and time separately. */
  date?: string;
  /** Separate time string if the API returns date and time separately. */
  time?: string;
  /** Combined ISO datetime returned by the backend (e.g. "2025-12-22T20:00:00"). */
  eventDate?: string;
  eventEndDate?: string;
  /** UUID/GUID used by the ticketing API (_api/events/{guid}). */
  eventEntityId?: string;
  venueId: string;
  venueName: string;
  venueCity: string;
  soldOut: boolean;
  hasParking: boolean;
  hasSeats: boolean;
  duration: number;
  intermission: number;
  accessibility: number;
  accessInfo: string;
  venueMapUrl: string;
  isStreaming: boolean;
  hasOffer: boolean;
  /**
   * Streaming page URL, when the backend provides it (mirrors web's `PlayEvent.GetStreamingPageURL`:
   * the play's `streaming-url` for external streams, otherwise `{host}/streaming/{eventId}/`).
   */
  streamingPageURL?: string | null;
  /** Season tickets: renewal is open for this event (web: PlayEvent.IsRenewEnabled / "/Site/Settings/RenewOrder"). */
  isRenewEnabled?: boolean;
  /** Season tickets: while renewal is open, hide the normal booking button (web: "/Site/Settings/HideBookButtonWhileRenewEnabled"). */
  forbidNewBookingsWhileRenewEnabled?: boolean;
  producerId: string;
  producerName: string;
  cancellationPolicy: number;
  allowCancel: boolean;
  allowUpdate: boolean;
  /** API typo preserved — false means Teller returns seats directly at section=0 (no map image). */
  hasNumberedSeats?: boolean;
  hasTwoLevelFoolrplan?: boolean;
  isBookingInactive?: boolean;
  showAvailability?: boolean;
  availabilityPercentage?: number;
  lowestPrice?: number;
}

export interface MappedEventDate {
  playTitle: string;
  eventId: string;
  eventGuid: string;
  eventCode: string;
  date: string;
  endDate: string;
  time: string;
  duration: number | null;
  intermission: number;
  accessibility: number;
  accessInfo: string;
  venueMapUrl: string;
  isStreaming: boolean;
  hasOffer: boolean;
  /** URL opened by the "Watch Online" button; null when the date is not a streaming event. */
  streamingPageUrl: string | null;
  /** Season tickets: show the "Renew" button (needs the event GUID for the find-reservation URL). */
  isRenewEnabled: boolean;
  /** Season tickets: hide the booking button while renewal is open. */
  forbidNewBookingsWhileRenewEnabled: boolean;
  venue: {
    id: string;
    name: string;
    city: string;
  };
  soldOut: boolean;
  hasParking: boolean;
  hasSeats: boolean;
  allowCancel: boolean;
  allowUpdate: boolean;
  /** Producer id as the API sends it (e.g. "2538" = Olympiacos); absent for venue-page dates */
  producerId?: string;
  producerName: string;
  hasNumberedSeats: boolean;
  hasTwoLevelFloorplan: boolean;
  isBookingInactive?: boolean;
  showAvailability?: boolean;
  availabilityPercentage?: number;
  lowestPrice?: number;
  availabilityColor?: string;
  /** Free-text date shown instead of the formatted one (e.g. "Κάθε Σάββατο"); venue dates only for now. */
  customDate?: string | null;
  /** Free-text time shown instead of `time` (e.g. "Προσεχώς"); venue dates only for now. */
  customTime?: string | null;
}

// ─── Media (events/media) ────────────────────────────────────────────────────────

export interface EventMediaItem {
  src: string;
  title: string;
  type: string;
}

export interface MappedEventMedia {
  images: { url: string }[];
  videos: { url: string; thumbnailUrl: string; title: string }[];
}

// ─── Organizers (playdetails/getProducers) ───────────────────────────────────────

export interface EventOrganizer {
  name: string;
  friendlyName: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
  email: string;
  fiscalCode: string;
  fiscalOffice: string;
}

// ─── Code lookup (playdetails/getcode) ───────────────────────────────────────────

export interface EventCode {
  code: string;
}

export interface MappedEventOrganizer {
  displayName: string;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  fiscalCode: string | null;
  fiscalOffice: string | null;
}
