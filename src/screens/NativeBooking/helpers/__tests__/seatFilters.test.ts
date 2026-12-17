import { filterSectionOffers } from '../seatFilters';
import type { SectionOffer } from '../../../../types/ticketing';
import type { SeatFilters } from '../../../../store/useSectionPickerStore';

jest.mock('react-native-config', () => ({}));

const offer = (key: string, sectionCode: number, zoneId: number, price: number, availableSeats = 50): SectionOffer =>
  ({
    key,
    price,
    section: { sectionCode, name: `S${sectionCode}` },
    zone: { id: zoneId, name: `Z${zoneId}` },
    zoneSection: { seatTypeId: sectionCode, availableSeats },
  }) as unknown as SectionOffer;

const filters = (f: Partial<SeatFilters>): SeatFilters => ({
  quantity: 2,
  priceMin: null,
  priceMax: null,
  together: false,
  ...f,
});

describe('filterSectionOffers', () => {
  describe('floorplan list (one row per section)', () => {
    // Section 16: Premium 75€ (cheapest, the row) and VIP 90€. Section 12: 90€.
    const all = [offer('16-1', 16, 1, 75), offer('16-2', 16, 2, 90), offer('12-2', 12, 2, 90)];
    const rows = [offer('section-16', 16, 1, 75), offer('section-12', 12, 2, 90)];

    it('keeps rows that match', () => {
      const out = filterSectionOffers(rows, all, filters({ priceMin: 70, priceMax: 95 }));
      expect(out.map((o) => o.key)).toEqual(['section-16', 'section-12']);
    });

    it("swaps a row for the section's zone that is in range", () => {
      const out = filterSectionOffers(rows, all, filters({ priceMin: 85, priceMax: 95 }));
      expect(out.map((o) => o.key)).toEqual(['16-2', 'section-12']);
    });

    it('drops sections without enough free seats', () => {
      const tight = [offer('section-16', 16, 1, 75, 1)];
      expect(filterSectionOffers(tight, [offer('16-1', 16, 1, 75, 1)], filters({ quantity: 2 }))).toEqual([]);
    });
  });

  describe('flat venue (one row per zone, zones share seat types)', () => {
    // Seat type 2108 is shared by zones 1, 2 and 3.
    const all = [offer('2108-1', 2108, 1, 30), offer('2108-2', 2108, 2, 50), offer('2108-3', 2108, 3, 70)];
    const rows = [offer('zone-1', 2108, 1, 30), offer('zone-2', 2108, 2, 50), offer('zone-3', 2108, 3, 70)];

    it('never repeats a row (unique keys)', () => {
      const out = filterSectionOffers(rows, all, filters({ priceMin: 60, priceMax: 80 }));
      const keys = out.map((o) => o.key);
      expect(new Set(keys).size).toBe(keys.length);
    });

    it("keeps only the zones in range, without swapping in another zone's offer", () => {
      const out = filterSectionOffers(rows, all, filters({ priceMin: 40, priceMax: 80 }));
      expect(out.map((o) => o.key)).toEqual(['zone-2', 'zone-3']);
    });
  });
});
