/**
 * Teller API client.
 *
 * Teller serves venue floorplan and seat-map data via a single endpoint:
 *   GET https://teller.more.com/api/modules/data.ashx
 *
 * The Teller web API (teller.viva.gr) also provides an event-listing endpoint
 * that maps numeric eventId → eventEntityId (GUID) required by all Teller and
 * More.com ticketing calls.
 *
 * Both Teller endpoints require HTTP Basic auth.
 */

import axios from 'axios';
import Config from 'react-native-config';
import { parseFloorplan, parseSeatMap, parseAllSeatsOverview } from '../utils/tellerParser';
import type { Floorplan, SeatMapData } from '../types/ticketing';
import type { SeatOverview } from '../utils/tellerParser';

const TELLER_BASE = 'https://teller.more.com/api';
const TELLER_WEB_BASE = 'https://teller.viva.gr';
const DEFAULT_SEAT_SIZE = 10;

// Teller Basic-auth credentials (move to .env as TELLER_USER / TELLER_PASS)
const TELLER_AUTH = {
  username: (Config as any).TELLER_USER ?? 'fpatseas@realize.gr',
  password: (Config as any).TELLER_PASS ?? '123test!@#',
};

/** Axios instance for the Teller data.ashx endpoint (floorplans / seat maps).
 *  data.ashx is a public endpoint — no auth required. */
const tellerClient = axios.create({ baseURL: TELLER_BASE });

// ─── Event GUID resolution ────────────────────────────────────────────────────

interface TellerEventDto {
  eventEntityId: string;
  eventId: number;
  playTitle?: string;
  eventDate?: string;
  eventGroupCode?: string;
}

/** In-memory cache: numeric eventId → GUID. Populated on first call. */
const guidByEventId = new Map<number, string>();
let eventListFetched = false;

/** Fetch and cache the full Teller event list (eventId → eventEntityId). */
async function fetchEventList(): Promise<void> {
  if (eventListFetched) return;
  try {
    const response = await axios.get<TellerEventDto[]>(
      `${TELLER_WEB_BASE}/web/events/`,
      { auth: TELLER_AUTH },
    );
    for (const ev of response.data ?? []) {
      if (ev.eventEntityId) guidByEventId.set(ev.eventId, ev.eventEntityId);
    }
    eventListFetched = true;
  } catch {
    // Silently ignore — resolveEventGuid will retry on next call
  }
}

/**
 * Call this once during app initialisation (useInitialize) so the GUID map
 * is warm before the user opens any event.
 */
export function prefetchTellerEventGuids(): void {
  fetchEventList(); // fire-and-forget
}

/**
 * Resolve the Teller/ticketing GUID (eventEntityId) for a numeric eventId.
 *
 * Fetches `GET /web/events/` from teller.viva.gr once per app session and
 * caches the full list. Subsequent calls are instant.
 */
export async function resolveEventGuid(numericEventId: number | string): Promise<string | null> {
  const id = Number(numericEventId);
  if (guidByEventId.has(id)) return guidByEventId.get(id)!;
  await fetchEventList();
  return guidByEventId.get(id) ?? null;
}

// ─── All-seats overview (flat theaters) ──────────────────────────────────────

/**
 * Fetch every seat in the venue (section=0) for flat theaters that have no
 * floorplan image. Used to render the theater overview grid in SectionPickerScreen.
 */
export async function getAllSeatsOverview(
  eventGuid: string,
  seatSize: number = DEFAULT_SEAT_SIZE,
): Promise<SeatOverview> {
  const response = await tellerClient.get<string>('/modules/data.ashx', {
    params: {
      event: eventGuid,
      in: 'true',
      sz: seatSize,
      'av-mode': 'false',
      section: 0,
      modules: 'maps',
      id: '1',
    },
    responseType: 'text',
  });
  return parseAllSeatsOverview(response.data);
}

// ─── Floorplan ────────────────────────────────────────────────────────────────

/**
 * Fetch the upper-level floorplan for an event (section=0).
 * Returns section polygons + image URL for the interactive map.
 */
export async function getFloorplan(eventGuid: string): Promise<Floorplan> {
  const response = await tellerClient.get<string>('/modules/data.ashx', {
    params: {
      event: eventGuid,
      in: 'true',
      sz: DEFAULT_SEAT_SIZE,
      'av-mode': 'false',
      section: 0,
      modules: 'maps',
      id: '1',
    },
    responseType: 'text',
  });
  return parseFloorplan(response.data);
}

// ─── Seat map ─────────────────────────────────────────────────────────────────

/**
 * Fetch the seat-level map for one section.
 * Returns the raw seat grid data before display-rotation.
 */
export async function getSectionSeats(
  eventGuid: string,
  sectionCode: number,
  seatSize: number = DEFAULT_SEAT_SIZE,
): Promise<SeatMapData> {
  const response = await tellerClient.get<string>('/modules/data.ashx', {
    params: {
      event: eventGuid,
      in: 'true',
      sz: seatSize,
      'av-mode': 'false',
      section: sectionCode,
      modules: 'maps',
      id: '1',
    },
    responseType: 'text',
  });
  return parseSeatMap(response.data, sectionCode);
}
