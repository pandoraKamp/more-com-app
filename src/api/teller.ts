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

export async function getSectionSeatsOverview(
  eventGuid: string,
  sectionCode: number,
  seatSize: number = DEFAULT_SEAT_SIZE,
): Promise<SeatOverview> {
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
