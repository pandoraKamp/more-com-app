/**
 * Mapping functions for the event details APIs.
 *
 * Raw API shapes come from eventDetails.ts.
 * Each function transforms the raw response into a UI-ready model.
 */

import { Theme } from '@theme';
import type { EventContent, EventDate, EventMediaItem, EventOrganizer } from '../api/eventDetails';

// ─── Content ──────────────────────────────────────────────────────────────────

export interface MappedEventContent {
  title: string;
  subtitle: string;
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
}

const stripHtml = (html: string) => html.replace(/<[^>]+>/g, '').trim();

export function mapEventContent(raw: EventContent): MappedEventContent {
  return {
    title: raw.header?.playTitle ?? raw.playTitle2Text ?? '',
    subtitle: raw.header?.playDate ?? '',
    bannerUrl: (raw.banner?.facebookImage || raw.banner?.metaSEO)?.split('?')[0],
    description: raw.body?.description ?? '',
    additionalText: raw.body?.additionalText ? stripHtml(raw.body.additionalText) : '',
    cast: raw.cast?.contentText ? stripHtml(raw.cast.contentText) : '',
    fromPriceIsVisible: raw.fromPrice?.isVisible ?? false,
    fromPrice: raw.fromPrice?.isVisible ? String(raw.fromPrice.startingPrice.replace(/[^0-9.]/g, '')) || null : null,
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
  };
}

// ─── Dates ────────────────────────────────────────────────────────────────────

export interface MappedEventDate {
  eventId: string;
  eventGuid: string;
  eventCode: string;
  date: string;
  time: string;
  duration: number | null;
  intermission: number;
  accessibility: number;
  accessInfo: string;
  venueMapUrl: string;
  isStreaming: boolean;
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
  producerName: string;
  hasNumberedSeats: boolean;
  hasTwoLevelFloorplan: boolean;
  isBookingInactive?: boolean;
  showAvailability?: boolean;
  availabilityPercentage?: number;
  lowestPrice?: number;
  availabilityColor?: string;
}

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
  if (isSoldOut && percentage === 0) return Theme.colors.red[500]; // red
  if (percentage < 50) return Theme.colors.orange[500]; // orange
  return Theme.colors.green[500]; // green
};

export function mapEventDate(raw: EventDate): MappedEventDate {
  const { date, time } = parseDatetime(raw);
  return {
    eventId: raw.eventId,
    eventGuid: raw.eventEntityId ?? raw.eventId,
    eventCode: raw.eventCode,
    date,
    time,
    duration: raw.duration || null,
    intermission: raw.intermission ?? 0,
    accessibility: raw.accessibility ?? 0,
    accessInfo: raw.accessInfo ?? '',
    venueMapUrl: raw.venueMapUrl ?? '',
    isStreaming: raw.isStreaming ?? false,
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

// ─── Media ────────────────────────────────────────────────────────────────────

export interface MappedEventMedia {
  images: { url: string }[];
  videos: { url: string; thumbnailUrl: string; title: string }[];
}

const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|gif)$/i;

const getYoutubeThumbnail = (url: string): string => {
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

// ─── Organizers ───────────────────────────────────────────────────────────────

export interface MappedEventOrganizer {
  displayName: string;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
}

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
