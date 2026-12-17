// ─── Availability ─────────────────────────────────────────────────────────────

export interface Discount {
  /** Discount entity GUID (`discounts[].id`). */
  id: string;
  /** Integer discount id used in reservation calls (`discounts[].discountId`). */
  discountId: number;
  name: string;
  price: number;
  minQuantity: number;
  /** Already capped to available seats in section. 0 = unlimited. */
  maxQuantity: number;
  step: number;
  isSoldOut: boolean;
  isCouponCampaign: boolean;
}

export interface ZoneSection {
  /** Seat-type id; joins FloorplanSection.seatTypeId. */
  seatTypeId: number;
  name: string;
  hasNumberedSeats: boolean;
  availableSeats: number;
  discounts: Discount[];
}

export interface PriceZone {
  id: number;
  name: string;
  /** Server-formatted, e.g. `55€` or `55€ - 70€`. */
  priceRange: string;
  /** `#RRGGBB`, upper-case. */
  colorHex: string;
  sections: ZoneSection[];
}

export interface Campaign {
  id: number;
  promptMessage: string;
  needsEmailValidation: boolean;
}

export interface EventAvailability {
  name: string;
  /** 0 = backend did not specify. */
  maxTicketsPerOrder: number;
  hasNumberedSeats: boolean;
  zones: PriceZone[];
  venueId: number;
  /** Seat box size in pixels the Teller grid is drawn with. */
  seatSize: number;
  /** Teller section codes of sections without numbered seats. */
  unnumberedSectionCodes: Set<number>;
  currencySymbol: string;
  /** Relative path to a floorplan image for non-seated events, e.g. `/getattachment/...`. */
  floorplanImagePath: string | null;
  campaigns: Campaign[];
}

// ─── Floorplan ────────────────────────────────────────────────────────────────

export type StagePosition = 'top' | 'bottom' | 'left' | 'right';

export interface FloorplanPoint {
  x: number;
  y: number;
}

export interface FloorplanSection {
  /** Teller venue-section id. Used as the `section=` query param. */
  sectionCode: number;
  /** Seat-type id — joins ZoneSection.seatTypeId. */
  seatTypeId: number;
  name: string;
  stagePosition: StagePosition;
  /** Outline in image pixels. */
  points: FloorplanPoint[];
  /** Price-zone id → `#RRGGBB`. */
  zoneColors: Record<number, string>;
  /** Primary fill colour. */
  primaryColorHex: string;
}

export interface Floorplan {
  imageUrl: string;
  sections: FloorplanSection[];
  stageLabel?: string;
}

// ─── Section Catalog ─────────────────────────────────────────────────────────

export interface SectionOffer {
  section: FloorplanSection;
  zone: PriceZone;
  zoneSection: ZoneSection;
  discount: Discount;
  /** Unique key for this (section, zone) pair. */
  key: string;
  price: number;
}

// ─── Seat Map ─────────────────────────────────────────────────────────────────

export type SeatStatus = 'available' | 'taken' | 'unavailable';

export interface TicketSeat {
  seatId: number;
  zoneId: number;
  rowIndex: number;
  columnIndex: number;
  rowLabel: string;
  seatLabel: string;
  rowNumber: number | null;
  seatNumber: number | null;
  status: SeatStatus;
}

export interface SeatLine {
  label: string;
  number: number | null;
  /** Map from 1-based position index to seat. Holes are absent. */
  byPosition: Map<number, TicketSeat>;
}

export interface SeatGrid {
  lines: SeatLine[];
  positionCount: number;
  stagePosition: StagePosition;
}

export interface SeatMapData {
  sectionCode: number;
  stageLabel?: string;
  seats: TicketSeat[];
  rowCount: number;
  columnCount: number;
}

// ─── Reservation Requests ─────────────────────────────────────────────────────

export interface ReserveSeatsRequest {
  eventGuid: string;
  sectionCode: number;
  seatTypeId: number;
  zoneId: number;
  /** Per-seat discount mapping: seatId → numeric discountId */
  seatDiscounts: Record<number, number>;
  quantity: number;
}

export interface ReserveBestSeatsRequest {
  eventGuid: string;
  zoneId: number;
  seatTypeId: number;
  discountId: string;
  quantity: number;
  /** Several discounts of the zone at once; when set, replaces discountId/quantity. */
  discounts?: { discountId: string; quantity: number }[];
}

export interface ReservationResult {
  reservationId: string;
}
