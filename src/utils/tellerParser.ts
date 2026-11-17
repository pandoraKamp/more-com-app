/**
 * Teller parsing utilities.
 *
 * Teller's `data.ashx` endpoint returns a JavaScript string:
 *   var data_1 = {...json...};___loadScript_handler('1');
 *
 * The JSON payload has an `html` field containing either:
 *   - Floorplan: <img usemap> + <map> with <area> tags
 *   - Seat map:  flat <ul> with <li> elements
 */

import type {
  FloorplanPoint,
  FloorplanSection,
  Floorplan,
  SeatMapData,
  TicketSeat,
  SeatLine,
  SeatGrid,
  StagePosition,
  EventAvailability,
  PriceZone,
  ZoneSection,
  Discount,
  SectionOffer,
} from '../types/ticketing';

// ─── Script unwrapping ────────────────────────────────────────────────────────

const SCRIPT_WRAPPER = /^\s*var\s+data_\w+\s*=\s*(\{[\s\S]*\})\s*;\s*___loadScript_handler\(/;

export function unwrapTellerScript(body: string): Record<string, unknown> {
  const match = SCRIPT_WRAPPER.exec(body);
  if (!match) {
    throw new Error('Unexpected Teller script format');
  }
  return JSON.parse(match[1]) as Record<string, unknown>;
}

// ─── Floorplan HTML parsing ───────────────────────────────────────────────────

interface TellerArea {
  sectionCode: number;
  name: string;
  shape: string;
  points: FloorplanPoint[];
  stagePosition?: string;
  fillColor: string;
  zoneColors: Record<number, string>;
}

/** Extract `src` from the first `<img>` tag. */
function parseImgSrc(html: string): string | null {
  const match = /<img[^>]+src="([^"]+)"/i.exec(html);
  return match ? match[1] : null;
}

/** Parse comma-separated integer coordinate pairs. */
function parseCoords(coords: string): number[] | null {
  const parts = coords.split(',').map((p) => parseInt(p.trim(), 10));
  if (parts.some((n) => isNaN(n)) || parts.length % 2 !== 0) return null;
  return parts;
}

function rectCorners(coords: number[]): FloorplanPoint[] {
  const [x1, y1, x2, y2] = coords;
  return [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ];
}

function consecutivePairs(coords: number[]): FloorplanPoint[] {
  const points: FloorplanPoint[] = [];
  for (let i = 0; i < coords.length; i += 2) {
    points.push({ x: coords[i], y: coords[i + 1] });
  }
  return points;
}

/** Parse all `<area>` elements from a Teller floorplan html fragment. */
function parseFloorplanAreas(html: string): TellerArea[] {
  const areas: TellerArea[] = [];
  // Match each <area ... > or <area ... /> tag
  const areaRegex = /<area([^>]*?)(?:\/>|>)/gi;
  let areaMatch: RegExpExecArray | null;

  while ((areaMatch = areaRegex.exec(html)) !== null) {
    const attrs = areaMatch[1];

    const sectionId = extractAttrInt(attrs, 'data-section-id');
    const coordsStr = extractAttr(attrs, 'coords');
    const maphilightStr = extractAttr(attrs, 'data-maphilight');
    const colorsStr = extractAttr(attrs, 'data-colors');

    if (sectionId == null || !coordsStr || !maphilightStr || !colorsStr) continue;

    const coords = parseCoords(coordsStr);
    if (!coords) continue;

    const shape = extractAttr(attrs, 'shape') ?? '';
    const points =
      shape === 'rect' && coords.length === 4
        ? rectCorners(coords)
        : consecutivePairs(coords);

    let fillColor = '';
    try {
      const maphilight = JSON.parse(maphilightStr) as { fillColor?: string };
      fillColor = maphilight.fillColor ?? '';
    } catch {
      continue;
    }

    let zoneColors: Record<number, string> = {};
    try {
      const raw = JSON.parse(colorsStr) as Record<string, string>;
      for (const [k, v] of Object.entries(raw)) {
        const zoneId = parseInt(k, 10);
        if (!isNaN(zoneId)) zoneColors[zoneId] = v.toUpperCase();
      }
    } catch {
      continue;
    }

    areas.push({
      sectionCode: sectionId,
      name: extractAttr(attrs, 'data-section-name') ?? '',
      shape,
      points,
      stagePosition: extractAttr(attrs, 'data-stage-position') ?? undefined,
      fillColor,
      zoneColors,
    });
  }

  return areas;
}

/** Parse a Teller `sections[]` array from the script JSON. */
interface TellerSectionMeta {
  sectionCode: number;
  seatTypeId: number;
  stagePosition: string;
}

function parseSectionsMeta(
  sections: unknown,
): Map<number, TellerSectionMeta> {
  const map = new Map<number, TellerSectionMeta>();
  if (!Array.isArray(sections)) return map;
  for (const s of sections) {
    const sc = s.sc ?? s.sectionCode;
    const i = s.i ?? s.seatTypeId;
    const sp = s.sp ?? s.stagePosition ?? 'top';
    if (typeof sc === 'number' && typeof i === 'number') {
      map.set(sc, { sectionCode: sc, seatTypeId: i, stagePosition: sp });
    }
  }
  return map;
}

function stagePositionFromCode(code: string | undefined): StagePosition {
  switch ((code ?? '').toLowerCase()) {
    case 'b': case 'bottom': return 'bottom';
    case 'l': case 'left':   return 'left';
    case 'r': case 'right':  return 'right';
    case 't': case 'top':    return 'top';
    default:                  return 'top';
  }
}

/**
 * Build a `Floorplan` from the raw Teller script body for an event's upper level.
 * Throws on malformed data.
 */
export function parseFloorplan(scriptBody: string): Floorplan {
  const data = unwrapTellerScript(scriptBody);

  if (!data.html || !data.sections) {
    throw new Error('Teller returned no floorplan for this event');
  }
  if (data.floorplanType !== 1) {
    throw new Error('Teller floorplan is not multi-level');
  }

  const html = data.html as string;
  const src = parseImgSrc(html);
  if (!src) throw new Error('Teller floorplan has no image');

  const imageUrl = src.startsWith('//') ? `https:${src}` : src;
  const sectionsMeta = parseSectionsMeta(data.sections);
  const areas = parseFloorplanAreas(html);

  const floorplanSections: FloorplanSection[] = [];
  for (const area of areas) {
    const meta = sectionsMeta.get(area.sectionCode);
    if (!meta) continue;
    floorplanSections.push({
      sectionCode: area.sectionCode,
      seatTypeId: meta.seatTypeId,
      name: area.name,
      stagePosition: stagePositionFromCode(area.stagePosition ?? meta.stagePosition),
      points: area.points,
      zoneColors: area.zoneColors,
      primaryColorHex: `#${area.fillColor.toUpperCase()}`,
    });
  }

  const stageLabel =
    typeof data.stageText === 'string' && data.stageText.trim()
      ? data.stageText.trim()
      : undefined;

  return { imageUrl, sections: floorplanSections, stageLabel };
}

// ─── Seat map HTML parsing ────────────────────────────────────────────────────

/**
 * Parse `<li>` seat elements from a Teller section payload's `html` field.
 *
 * Each `<li>` carries:
 *   class="r-{row} s-{col} z-{zone} [available|taken|unavailable] ..."
 *   data-row="{rowLabel}"  data-seat="{seatLabel}"  data-d="{seatId}|{zoneId}"
 */
function parseSeatHtml(html: string): TicketSeat[] {
  const seats: TicketSeat[] = [];
  const liRegex = /<li([^>]*?)(?:\/>|>)/gi;
  let liMatch: RegExpExecArray | null;

  while ((liMatch = liRegex.exec(html)) !== null) {
    const attrs = liMatch[1];
    const classAttr = extractAttr(attrs, 'class') ?? '';
    const tokens = classAttr.split(/\s+/).filter(Boolean);

    const rowIndex = indexFromTokens(tokens, 'r-');
    const columnIndex = indexFromTokens(tokens, 's-');
    if (rowIndex == null || columnIndex == null) continue;

    const rowLabel = extractAttr(attrs, 'data-row') ?? '';
    const seatLabel = extractAttr(attrs, 'data-seat') ?? '';
    const dataD = extractAttr(attrs, 'data-d');

    let seatId = 0;
    let zoneId = 0;
    if (dataD) {
      const separatorIdx = dataD.indexOf('|');
      if (separatorIdx > 0) {
        seatId = parseInt(dataD.slice(0, separatorIdx), 10) || 0;
        zoneId = parseInt(dataD.slice(separatorIdx + 1), 10) || 0;
      }
    }

    const isSold = tokens.includes('seat-sd') || tokens.includes('taken') || tokens.includes('unavailable');
    const status = (isSold ? 'taken' : 'available') as 'taken' | 'available';

    seats.push({
      seatId,
      zoneId,
      rowIndex,
      columnIndex,
      rowLabel,
      seatLabel,
      rowNumber: numberOf(rowLabel),
      seatNumber: numberOf(seatLabel),
      status,
    });
  }

  return seats;
}

export interface OverviewSeat {
  /** Teller seat id; 0 for seat-na positions (not bookable). */
  seatId: number;
  rowIndex: number;
  columnIndex: number;
  /** Teller zone id (matches PriceZone.id); 0 = seat-na (not bookable). */
  zoneId: number;
  status: 'available' | 'taken' | 'unavailable' | 'na';
  /** True for seats physically on the stage (section name contains "σκηνής"). */
  isOnStage: boolean;
  /** Human-readable row label (e.g. "Σ03"), empty for unnumbered seats. */
  rowLabel: string;
  /** Human-readable seat label (e.g. "Θ09"), empty for unnumbered seats. */
  seatLabel: string;
  /** Section name from data-section attribute. */
  sectionName: string;
}

export interface SeatOverview {
  seats: OverviewSeat[];
  rowCount: number;
  columnCount: number;
  stageText?: string;
  /** First rowIndex that belongs to on-stage seats; null if none. */
  stageStartRow: number | null;
  /** Where the stage/court is relative to the seating area. */
  stagePosition: StagePosition;
}

/**
 * Parse ALL seats from a Teller section=0 response (flat-theater overview).
 * Unlike `parseSeatMap` this does NOT validate a section code and also
 * captures `seat-na` positions (zoneId=0) so the layout renders completely.
 */
export function parseAllSeatsOverview(scriptBody: string): SeatOverview {
  const data = unwrapTellerScript(scriptBody);
  const html = data.html as string | undefined;
  if (!html) throw new Error('Teller returned no seat data');

  const seats: OverviewSeat[] = [];
  const liRegex = /<li([^>]*?)(?:\/>|>)/gi;
  let m: RegExpExecArray | null;
  let rowCount = 0;
  let columnCount = 0;

  while ((m = liRegex.exec(html)) !== null) {
    const attrs = m[1];
    const classAttr = extractAttr(attrs, 'class') ?? '';
    const tokens = classAttr.split(/\s+/).filter(Boolean);

    const rowIndex = indexFromTokens(tokens, 'r-');
    const columnIndex = indexFromTokens(tokens, 's-');
    if (rowIndex == null || columnIndex == null) continue;

    // Teller overview tokens: 'sa' = available, 'seat-sd' = sold/taken, 'seat-na' = no seat
    // Real zone id (matches PriceZone.id) is in data-d after '|'
    const isNa = tokens.includes('seat-na');
    let zoneId = 0;
    let status: OverviewSeat['status'];

    const sectionName = extractAttr(attrs, 'data-section') ?? '';
    const isOnStage = sectionName.toLowerCase().includes('σκηνής') ||
      sectionName.toLowerCase().includes('σκηνη');
    const rowLabel = extractAttr(attrs, 'data-row') ?? '';
    const seatLabel = extractAttr(attrs, 'data-seat') ?? '';

    let seatId = 0;
    if (isNa) {
      status = 'na';
    } else {
      const dataD = extractAttr(attrs, 'data-d');
      if (dataD) {
        const sep = dataD.indexOf('|');
        if (sep > 0) {
          seatId = parseInt(dataD.slice(0, sep), 10) || 0;
          zoneId = parseInt(dataD.slice(sep + 1), 10) || 0;
        }
      }
      if (tokens.includes('sa')) status = 'available';
      else if (tokens.includes('seat-sd')) status = 'taken';
      else status = 'na';
    }

    seats.push({ seatId, rowIndex, columnIndex, zoneId, status, isOnStage, rowLabel, seatLabel, sectionName });
    if (rowIndex > rowCount) rowCount = rowIndex;
    if (columnIndex > columnCount) columnCount = columnIndex;
  }

  const stageText =
    typeof data.stageText === 'string' && data.stageText.trim()
      ? data.stageText.trim()
      : undefined;

  const stageRows = seats.filter((s) => s.isOnStage).map((s) => s.rowIndex);
  const stageStartRow = stageRows.length > 0 ? Math.min(...stageRows) : null;

  // Derive stagePosition from sections metadata if present
  const sectionsMeta = parseSectionsMeta(data.sections);
  const firstMeta = sectionsMeta.size > 0 ? sectionsMeta.values().next().value : undefined;
  const stagePosition = stagePositionFromCode(firstMeta?.stagePosition);

  return { seats, rowCount, columnCount, stageText, stageStartRow, stagePosition };
}

/**
 * Build a `SeatMapData` from the raw Teller script body for one section.
 * Throws on malformed data or section mismatch.
 */
export function parseSeatMap(
  scriptBody: string,
  requestedSectionCode: number,
): SeatMapData {
  const data = unwrapTellerScript(scriptBody);

  if (!data.html) {
    throw new Error('Teller returned no seat map for this event');
  }
  if (data.selectedSection !== requestedSectionCode) {
    throw new Error('Teller returned a different section');
  }

  const seats = parseSeatHtml(data.html as string);
  if (seats.length === 0) {
    throw new Error('Teller returned no seats for this section');
  }

  let rowCount = 0;
  let columnCount = 0;
  for (const seat of seats) {
    if (seat.rowIndex > rowCount) rowCount = seat.rowIndex;
    if (seat.columnIndex > columnCount) columnCount = seat.columnIndex;
  }

  const stageLabel =
    typeof data.stageText === 'string' && data.stageText.trim()
      ? data.stageText.trim()
      : undefined;

  return {
    sectionCode: requestedSectionCode,
    stageLabel,
    seats,
    rowCount,
    columnCount,
  };
}

// ─── Seat Grid ─────────────────────────────────────────────────────────────────

/**
 * Port of Flutter's `TicketSeatGrid.fromMap()`.
 *
 * Rotates the Teller plan-view grid so the court edge named by `stagePosition`
 * is on top (nearest to line 1). Never mirrors — left/right stay physically true.
 *
 * With R rows, S columns (1-based):
 *   top:    (r, s) → (r,     s)
 *   bottom: (r, s) → (R−r+1, S−s+1)
 *   left:   (r, s) → (s,     R−r+1)
 *   right:  (r, s) → (S−s+1, r)
 */
export function buildSeatGrid(map: SeatMapData, stagePosition: StagePosition): SeatGrid {
  const { rowCount: R, columnCount: S, seats } = map;
  const alongRows = stagePosition === 'top' || stagePosition === 'bottom';
  const lineCount = alongRows ? R : S;
  const positionCount = alongRows ? S : R;

  const cells = new Map<number, Map<number, TicketSeat>>();

  for (const seat of seats) {
    const [line, position] = cellFor(seat, stagePosition, R, S);
    if (!cells.has(line)) cells.set(line, new Map());
    cells.get(line)!.set(position, seat);
  }

  const lines: SeatLine[] = [];
  for (let line = 1; line <= lineCount; line++) {
    const byPosition = cells.get(line) ?? new Map<number, TicketSeat>();
    const positions = [...byPosition.keys()].sort((a, b) => a - b);
    const first = positions.length > 0 ? byPosition.get(positions[0]) : undefined;
    lines.push({
      label: first?.rowLabel ?? '',
      number: first?.rowNumber ?? null,
      byPosition,
    });
  }

  return { lines, positionCount, stagePosition };
}

function cellFor(
  seat: TicketSeat,
  stagePosition: StagePosition,
  R: number,
  S: number,
): [number, number] {
  switch (stagePosition) {
    case 'top':    return [seat.rowIndex, seat.columnIndex];
    case 'bottom': return [R - seat.rowIndex + 1, S - seat.columnIndex + 1];
    case 'left':   return [seat.columnIndex, R - seat.rowIndex + 1];
    case 'right':  return [S - seat.columnIndex + 1, seat.rowIndex];
  }
}

// ─── Seat pre-selection ───────────────────────────────────────────────────────

/**
 * Pre-selects `count` available seats that belong to `zoneId`, favouring
 * grouped consecutive runs so seats are physically together.
 */
export function preselectSeats(
  grid: SeatGrid,
  zoneId: number,
  count: number,
): TicketSeat[] {
  if (count <= 0) return [];

  // Collect runs of consecutive available seats in the same zone per line
  const runs: TicketSeat[][] = [];
  for (const line of grid.lines) {
    const positions = [...line.byPosition.keys()].sort((a, b) => a - b);
    let run: TicketSeat[] = [];
    for (const pos of positions) {
      const seat = line.byPosition.get(pos)!;
      if (seat.zoneId === zoneId && seat.status === 'available') {
        if (run.length > 0) {
          const prevPos = [...line.byPosition.keys()]
            .filter((p) => p < pos)
            .sort((a, b) => b - a)[0];
          if (prevPos !== undefined && pos - prevPos === 1) {
            run.push(seat);
          } else {
            runs.push(run);
            run = [seat];
          }
        } else {
          run = [seat];
        }
      } else {
        if (run.length > 0) runs.push(run);
        run = [];
      }
    }
    if (run.length > 0) runs.push(run);
  }

  // Sort runs by length descending, prefer longer runs
  runs.sort((a, b) => b.length - a.length);

  const selected: TicketSeat[] = [];
  for (const run of runs) {
    if (selected.length >= count) break;
    const needed = count - selected.length;
    // Take a middle slice of the run
    const start = Math.max(0, Math.floor((run.length - needed) / 2));
    selected.push(...run.slice(start, start + needed));
  }

  return selected.slice(0, count);
}

// ─── Section catalog helpers ──────────────────────────────────────────────────


/**
 * Returns the un-discounted (full-price) line for a zone × section, which is
 * the only fare the app sells. It is the discount whose price equals the
 * zone's own price (within half a cent — same logic as PAO Flutter).
 */
export function fullPriceDiscountOf(
  zone: PriceZone,
  section: ZoneSection,
): Discount | null {
  const fullPrice = parsePriceRange(zone.priceRange);
  if (fullPrice == null) return null;
  return (
    section.discounts.find((d) => Math.abs(d.price - fullPrice) < 0.005) ?? null
  );
}

/** `55€` → 55, `10€ - 25€` → 25, `Free`/`Δωρεάν` → 0, `-` or empty → null. */
export function parsePriceRange(priceRange: string): number | null {
  const numbers = [...priceRange.matchAll(/\d+(?:[.,]\d+)?/g)]
    .map((m) => parseFloat(m[0].replace(',', '.')));
  if (numbers.length > 0) return Math.max(...numbers);
  const text = priceRange.trim().toLowerCase();
  if (text === 'free' || text === 'δωρεάν') return 0;
  return null;
}

function sectionNameComparator(a: string, b: string): number {
  const numA = /^(\d+)(.*)$/.exec(a);
  const numB = /^(\d+)(.*)$/.exec(b);
  if (numA && numB) {
    const byNum = parseInt(numA[1], 10) - parseInt(numB[1], 10);
    return byNum !== 0 ? byNum : numA[2].localeCompare(numB[2]);
  }
  if (numA) return -1;
  if (numB) return 1;
  return a.localeCompare(b);
}

/**
 * Every (section, zone) offer with enough available seats for `quantity` and
 * an admissible full-price discount line. Sorted by section name (then price)
 * or, with `sortByPrice`, by price (then section name).
 */
export function offersFor(
  availability: EventAvailability,
  floorplanSections: FloorplanSection[],
  quantity: number,
  sortByPrice = false,
): SectionOffer[] {
  const sectionByType = new Map(floorplanSections.map((s) => [s.seatTypeId, s]));
  const offers: SectionOffer[] = [];

  for (const zone of availability.zones) {
    for (const zoneSection of zone.sections) {
      const section = sectionByType.get(zoneSection.seatTypeId);
      if (!section || zoneSection.availableSeats < quantity) continue;
      const discount = fullPriceDiscountOf(zone, zoneSection);
      if (
        !discount ||
        discount.isSoldOut ||
        discount.minQuantity > quantity ||
        (discount.maxQuantity > 0 && discount.maxQuantity < quantity)
      ) {
        continue;
      }
      offers.push({
        section,
        zone,
        zoneSection,
        discount,
        key: `${section.sectionCode}-${zone.id}`,
        price: discount.price,
      });
    }
  }

  offers.sort(
    sortByPrice
      ? (a, b) => a.price - b.price || sectionNameComparator(a.section.name, b.section.name)
      : (a, b) => sectionNameComparator(a.section.name, b.section.name) || a.price - b.price,
  );

  return offers;
}

/**
 * Same as `offersFor` but for flat (single-level) theaters that have no
 * floorplan image. Synthesises minimal FloorplanSection stubs from the
 * availability data so the section list can be displayed without a map.
 */
export function offersForFlatTheater(
  availability: EventAvailability,
  quantity: number,
  sortByPrice = false,
): SectionOffer[] {
  // For flat theaters, build one offer per (zone × section) pair without
  // requiring the discount price to match the zone's price range max.
  // This handles events where the price range shows "13€ - 18€" but the
  // only available discount is 13€ (early bird), which would fail fullPriceDiscountOf.
  const offers: SectionOffer[] = [];

  for (const zone of availability.zones) {
    for (const zoneSection of zone.sections) {
      if (zoneSection.availableSeats < quantity) continue;

      // Pick the priciest available discount that fits the quantity
      const discount = zoneSection.discounts
        .filter((d) =>
          !d.isSoldOut &&
          d.minQuantity <= quantity &&
          (d.maxQuantity === 0 || d.maxQuantity >= quantity),
        )
        .sort((a, b) => b.price - a.price)[0];

      if (!discount) continue;

      const section: FloorplanSection = {
        sectionCode: zoneSection.seatTypeId,
        seatTypeId: zoneSection.seatTypeId,
        name: zoneSection.name,
        stagePosition: 'bottom',
        points: [],
        zoneColors: {},
        primaryColorHex: '',
      };

      offers.push({
        section,
        zone,
        zoneSection,
        discount,
        key: `${zoneSection.seatTypeId}-${zone.id}`,
        price: discount.price,
      });
    }
  }

  offers.sort(
    sortByPrice
      ? (a, b) => a.price - b.price || sectionNameComparator(a.zone.name, b.zone.name)
      : (a, b) => sectionNameComparator(a.zone.name, b.zone.name) || a.price - b.price,
  );

  return offers;
}

/**
 * One SectionOffer per floorplan section. For sections that appear in multiple
 * price zones, picks the cheapest valid zone as representative. The full set
 * of zones for a section is available via `offersFor` filtered by sectionCode.
 * Use this for the section list UI. Use `offersFor` for floorplan polygon matching.
 */
export function offersPerSection(
  availability: EventAvailability,
  floorplanSections: FloorplanSection[],
  quantity: number,
  sortByPrice = false,
): SectionOffer[] {
  const offers: SectionOffer[] = [];

  for (const section of floorplanSections) {
    let best: SectionOffer | null = null;

    for (const zone of availability.zones) {
      const zoneSection = zone.sections.find((zs) => zs.seatTypeId === section.seatTypeId);
      if (!zoneSection || zoneSection.availableSeats < quantity) continue;
      const discount = fullPriceDiscountOf(zone, zoneSection);
      if (
        !discount ||
        discount.isSoldOut ||
        discount.minQuantity > quantity ||
        (discount.maxQuantity > 0 && discount.maxQuantity < quantity)
      ) {
        continue;
      }
      const candidate: SectionOffer = {
        section,
        zone,
        zoneSection,
        discount,
        key: `section-${section.sectionCode}`,
        price: discount.price,
      };
      if (!best || candidate.price < best.price) best = candidate;
    }

    if (best) offers.push(best);
  }

  offers.sort(
    sortByPrice
      ? (a, b) => a.price - b.price || sectionNameComparator(a.section.name, b.section.name)
      : (a, b) => sectionNameComparator(a.section.name, b.section.name) || a.price - b.price,
  );

  return offers;
}

/**
 * One SectionOffer per price zone (pricelist entry) for venues with a floorplan.
 * Picks the first valid zoneSection as the zone's representative.
 * Use this for the section list UI. Use `offersFor` for floorplan polygon matching.
 */
export function offersPerZone(
  availability: EventAvailability,
  floorplanSections: FloorplanSection[],
  quantity: number,
  sortByPrice = false,
): SectionOffer[] {
  const sectionByType = new Map(floorplanSections.map((s) => [s.seatTypeId, s]));
  const offers: SectionOffer[] = [];

  for (const zone of availability.zones) {
    for (const zoneSection of zone.sections) {
      const section = sectionByType.get(zoneSection.seatTypeId);
      if (!section || zoneSection.availableSeats < quantity) continue;
      const discount = fullPriceDiscountOf(zone, zoneSection);
      if (
        !discount ||
        discount.isSoldOut ||
        discount.minQuantity > quantity ||
        (discount.maxQuantity > 0 && discount.maxQuantity < quantity)
      ) {
        continue;
      }
      offers.push({
        section,
        zone,
        zoneSection,
        discount,
        key: `zone-${zone.id}`,
        price: discount.price,
      });
      break; // one representative section per zone
    }
  }

  offers.sort(
    sortByPrice
      ? (a, b) => a.price - b.price || sectionNameComparator(a.zone.name, b.zone.name)
      : (a, b) => sectionNameComparator(a.zone.name, b.zone.name) || a.price - b.price,
  );

  return offers;
}

/**
 * One SectionOffer per price zone for flat (non-floorplan) theaters.
 * Picks the priciest available discount across all sections in each zone.
 */
export function offersPerZoneFlat(
  availability: EventAvailability,
  quantity: number,
  sortByPrice = false,
): SectionOffer[] {
  const offers: SectionOffer[] = [];

  for (const zone of availability.zones) {
    let zoneOffer: SectionOffer | null = null;
    for (const zoneSection of zone.sections) {
      if (zoneSection.availableSeats < quantity) continue;
      const discount = zoneSection.discounts
        .filter(
          (d) =>
            !d.isSoldOut &&
            d.minQuantity <= quantity &&
            (d.maxQuantity === 0 || d.maxQuantity >= quantity),
        )
        .sort((a, b) => b.price - a.price)[0];
      if (!discount) continue;
      if (!zoneOffer || discount.price > zoneOffer.price) {
        const section: FloorplanSection = {
          sectionCode: zoneSection.seatTypeId,
          seatTypeId: zoneSection.seatTypeId,
          name: zoneSection.name,
          stagePosition: 'bottom',
          points: [],
          zoneColors: {},
          primaryColorHex: '',
        };
        zoneOffer = {
          section,
          zone,
          zoneSection,
          discount,
          key: `zone-${zone.id}`,
          price: discount.price,
        };
      }
    }
    if (zoneOffer) offers.push(zoneOffer);
  }

  offers.sort(
    sortByPrice
      ? (a, b) => a.price - b.price || sectionNameComparator(a.zone.name, b.zone.name)
      : (a, b) => sectionNameComparator(a.zone.name, b.zone.name) || a.price - b.price,
  );

  return offers;
}

export function eligibleSectionCodes(
  availability: EventAvailability,
  floorplanSections: FloorplanSection[],
  quantity: number,
): Set<number> {
  return new Set(offersFor(availability, floorplanSections, quantity).map((o) => o.section.sectionCode));
}

// ─── Attribute parsing helpers ────────────────────────────────────────────────

/** Extract an attribute value from an HTML attribute string. Handles both quote styles. */
function extractAttr(attrs: string, name: string): string | null {
  // Single-quoted
  let re = new RegExp(`${name}='([^']*)'`, 'i');
  let m = re.exec(attrs);
  if (m) return m[1];
  // Double-quoted
  re = new RegExp(`${name}="([^"]*)"`, 'i');
  m = re.exec(attrs);
  if (m) return m[1];
  return null;
}

function extractAttrInt(attrs: string, name: string): number | null {
  const v = extractAttr(attrs, name);
  if (v == null) return null;
  const n = parseInt(v, 10);
  return isNaN(n) ? null : n;
}

function indexFromTokens(tokens: string[], prefix: string): number | null {
  for (const token of tokens) {
    if (token.startsWith(prefix)) {
      const n = parseInt(token.slice(prefix.length), 10);
      return isNaN(n) ? null : n;
    }
  }
  return null;
}

/** `Σ6` → 6, `Θ12` → 12, `A` → null. */
function numberOf(label: string): number | null {
  const n = parseInt(label.replace(/^\D+/, ''), 10);
  return isNaN(n) ? null : n;
}
