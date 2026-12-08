/**
 * Mapping functions for the event details APIs.
 *
 * Raw API shapes and mapped models live in types/eventDetails.ts.
 * Each function transforms the raw response into a UI-ready model.
 */

import Config from 'react-native-config';
import { Theme } from '@theme';
import type {
  EventArtist,
  EventContent,
  EventDate,
  EventMediaItem,
  EventMovie,
  EventOrganizer,
  MappedEventArtist,
  MappedEventContent,
  MappedEventDate,
  MappedEventMedia,
  MappedMovie,
  MappedEventOrganizer,
} from '../types/eventDetails';

// ─── Content ─────────────────────────────────────────────────────────────────────

const orNull = (value?: string | null) => (value && value.trim() ? value.trim() : null);

export function mapMovie(raw: EventMovie): MappedMovie {
  const duration = parseInt(raw.duration, 10);
  return {
    genres: (raw.genres ?? '')
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean),
    year: orNull(raw.year),
    duration: Number.isFinite(duration) && duration > 0 ? duration : null,
    rating: raw.voteAverage && raw.voteAverage > 0 ? raw.voteAverage : null,
    director: orNull(raw.director),
    writer: orNull(raw.writer),
    posterUrl: orNull(raw.posterUrl),
  };
}

/**
 * Parses a localized price string ("7,00 €", "€7.00", "1.234,50 €") into a plain decimal string ("7.00", "1234.50").
 * The last '.' or ',' is the decimal separator; any earlier ones are thousands separators.
 */
const parseLocalizedPrice = (value?: string | null): string | null => {
  const cleaned = (value ?? '').replace(/[^0-9.,]/g, '');
  if (!cleaned) return null;
  const lastSep = Math.max(cleaned.lastIndexOf('.'), cleaned.lastIndexOf(','));
  const hasDecimals = lastSep > -1 && cleaned.length - lastSep - 1 !== 3; // "1.234" → thousands, not decimals
  const normalized = hasDecimals
    ? `${cleaned.slice(0, lastSep).replace(/[.,]/g, '')}.${cleaned.slice(lastSep + 1)}`
    : cleaned.replace(/[.,]/g, '');
  return Number.isFinite(Number(normalized)) ? normalized : null;
};

export function mapEventContent(raw: EventContent): MappedEventContent {
  return {
    title: raw.header?.playTitle ?? raw.playTitle2Text ?? '',
    subtitle: raw.header?.playDate ?? '',
    isMovie: raw?.isMovie ?? false,
    bannerUrl: (raw.banner?.facebookImage || raw.banner?.metaSEO)?.split('?')[0],
    description: raw.body?.description ?? '',
    additionalText: raw.body?.additionalText?.trim() ?? '',
    cast: raw.cast?.contentText?.trim() ?? '',
    fromPriceIsVisible: raw.fromPrice?.isVisible ?? false,
    fromPrice: raw.fromPrice?.isVisible ? parseLocalizedPrice(raw.fromPrice.startingPrice) : null,
    buyButtonLabel: raw.ticketsButtonText || 'Buy Tickets',
    isStreaming: raw.isStreaming ?? false,
    allowCancel: raw.cancellationPolicy?.cancellationsAllowed ?? false,
    allowUpdate: raw.cancellationPolicy?.reIssueAllowed ?? false,
    cancellationPolicy: raw.cancellationPolicy?.allowCancel ?? 0,
    nodeAliasPath: raw.nodeAliasPath ?? '',
    category: raw.header?.category ?? '',
    documentType: raw.documentType ?? '',
    playDate: raw.header?.playDate ?? '',
    playVenue: raw.header?.playVenue ?? '',
    venueAddress: raw.header?.venueAddress ?? '',
    venueCity: raw.header?.venueCity ?? '',
    multipleVenues: raw.header?.multipleVenues ?? false,
    movie: raw.movie ? mapMovie(raw.movie) : null,
  };
}

// The API returns coordinates with a locale decimal comma (e.g. "38,0002866"),
// which parseFloat would truncate at the comma — normalise to a dot first.
export const parseCoordinate = (value?: string | null): string | null => {
  if (!value) return null;
  const parsed = parseFloat(String(value).trim().replace(',', '.'));
  return Number.isFinite(parsed) ? parsed.toString() : null;
};

export const mapEventCoordinates = (raw: EventContent): { latitude: string | null; longitude: string | null } => ({
  latitude: parseCoordinate(raw.header?.venueLatitude),
  longitude: parseCoordinate(raw.header?.venueLongitude),
});

export function mapEventArtist(raw: EventArtist): MappedEventArtist {
  return {
    nodeId: raw.cmsNodeId,
    name: raw.name?.trim() ?? '',
    character: raw.character?.trim() || null,
    imageUrl: raw.imageUrl || null,
    profileUrl: raw.profileUrl || null,
  };
}

export function mapEventArtists(raw?: EventArtist[] | null): MappedEventArtist[] {
  return (raw ?? []).map(mapEventArtist).filter((artist) => !!artist.name);
}

// ─── Dates ───────────────────────────────────────────────────────────────────────

function parseDatetime(raw: EventDate): { date: string; time: string } {
  // Prefer separate date/time fields if present
  if (raw.date) return { date: raw.date, time: raw.time ?? '' };
  // Fall back to the combined ISO datetime field the API actually returns
  if (raw.eventDate) {
    const [datePart, timePart] = raw.eventDate.split('T');
    return { date: datePart ?? '', time: (timePart ?? '').slice(0, 5) };
  }
  return { date: '', time: '' };
}

const getAvailabilityColor = (percentage: number, isSoldOut: boolean): string => {
  if (isSoldOut) return Theme.colors.red[500]; // red
  if (percentage < 50) return Theme.colors.orange[500]; // orange
  return Theme.colors.green[500]; // green
};

/**
 * Same rules as the web event page (PlayEvent.GetStreamingPageURL + ticketsV3.js):
 * only streaming events get a URL; prefer the one the backend sends (covers external streams),
 * otherwise fall back to the internal streaming page `{host}/streaming/{eventId}/`.
 */
const getStreamingPageUrl = (raw: EventDate): string | null => {
  if (!raw.isStreaming) return null;
  const apiUrl = raw.streamingPageURL?.trim();
  if (apiUrl) return apiUrl.startsWith('http') ? apiUrl : `${Config.BASE_URL_HOME}/${apiUrl.replace(/^\//, '')}`;
  if (!raw.eventId) return null;
  return `${Config.BASE_URL_HOME}/streaming/${raw.eventId}/`;
};

/**
 * Season-ticket renewal page, same as web (ScheduleDisplayV3.ascx.vb):
 * `{host}/tickets/{lang/}find-reservation/{eventGuid}` — no language segment for Greek.
 */
export const getFindReservationUrl = (eventGuid: string, languageCode?: string): string => {
  const lang = (languageCode ?? '').split(/[-_]/)[0].toLowerCase();
  const langSegment = lang && lang !== 'el' ? `${lang}/` : '';
  return `${Config.BASE_URL_HOME}/tickets/${langSegment}find-reservation/${eventGuid}`;
};

export function mapEventDate(raw: EventDate): MappedEventDate {
  const { date, time } = parseDatetime(raw);
  return {
    playTitle: raw.playTitle ?? "",
    eventId: raw.eventId,
    eventGuid: raw.eventEntityId ?? raw.eventId,
    eventCode: raw.eventCode,
    date,
    endDate: raw.eventEndDate ?? '',
    time,
    duration: raw.duration || null,
    intermission: raw.intermission ?? 0,
    accessibility: raw.accessibility ?? 0,
    accessInfo: raw.accessInfo ?? '',
    venueMapUrl: raw.venueMapUrl ?? '',
    isStreaming: raw.isStreaming ?? false,
    streamingPageUrl: getStreamingPageUrl(raw),
    // find-reservation needs the event GUID, so renew is only possible when the API sends it
    isRenewEnabled: !!raw.isRenewEnabled && !!raw.eventEntityId,
    forbidNewBookingsWhileRenewEnabled: !!raw.forbidNewBookingsWhileRenewEnabled,
    venue: {
      id: raw.venueId,
      name: raw.venueName,
      city: raw.venueCity,
    },
    soldOut: raw.soldOut,
    hasParking: raw.hasParking,
    hasSeats: raw.hasSeats,
    allowCancel: raw.allowCancel,
    allowUpdate: raw.allowUpdate,
    producerName: raw.producerName,
    hasNumberedSeats: raw.hasNumberedSeats ?? true,
    hasTwoLevelFloorplan: raw.hasTwoLevelFoolrplan ?? false,
    showAvailability: raw.showAvailability ?? false,
    availabilityPercentage: raw.availabilityPercentage ?? 0,
    isBookingInactive: raw.isBookingInactive ?? false,
    lowestPrice: raw.lowestPrice ?? 0,
    availabilityColor: getAvailabilityColor(raw.availabilityPercentage, raw.soldOut) ?? Theme.colors.grey[600],
  };
}

export function mapEventDates(raw: EventDate[]): MappedEventDate[] {
  return raw.map(mapEventDate);
}

// ─── Media ───────────────────────────────────────────────────────────────────────

export const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|gif)$/i;

export const getYoutubeThumbnail = (url: string): string => {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/);
  return match ? `https://img.youtube.com/vi/${match[1]}/hqdefault.jpg` : '';
};

export function mapEventMedia(raw: EventMediaItem[]): MappedEventMedia {
  const images: MappedEventMedia['images'] = [];
  const videos: MappedEventMedia['videos'] = [];

  for (const item of raw) {
    if (item.title === 'photo' || IMAGE_EXTENSIONS.test(item.src)) {
      images.push({ url: item.src });
    } else if (item.type === 'iframe') {
      videos.push({ url: item.src, thumbnailUrl: getYoutubeThumbnail(item.src), title: item.title ?? '' });
    }
  }

  return { images, videos };
}

// ─── Organizers ──────────────────────────────────────────────────────────────────

export function mapEventOrganizer(raw: EventOrganizer): MappedEventOrganizer {
  return {
    displayName: raw.friendlyName || raw.name || '',
    address: raw.address || null,
    city: raw.city || null,
    postalCode: raw.postalCode || null,
    phone: raw.phone || null,
    email: raw.email || null,
  };
}

export function mapEventOrganizers(raw: EventOrganizer[]): MappedEventOrganizer[] {
  return raw.map(mapEventOrganizer);
}
