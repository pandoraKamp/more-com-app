import { certOptionsForNationality, orderNationalityCertFields } from '../src/screens/Reservation/nationalityCertOrder';
import type { PickListOption, TicketPersonFormField } from '../src/types/reservation';

const field = (id: string, sortOrder: number, ticketPersonMap: string | null = null): TicketPersonFormField => ({
  dynamicAttributeId: id,
  dataTypeCode: 0,
  attributeName: id,
  sortOrder,
  required: false,
  ticketPersonMap,
  pickListOptions: [],
  content: '',
  width: 100,
  visibleWhere: 1,
  notRequiredForFreeTickets: false,
});

const option = (optionValue: string, sortOrder: number): PickListOption => ({
  dynamicPickListOptionID: `opt-${optionValue}`,
  displayText: `Option ${optionValue}`,
  optionValue,
  sortOrder,
});

const ids = (fields: TicketPersonFormField[]) => fields.map((f) => f.dynamicAttributeId);
const values = (options: PickListOption[]) => options.map((o) => o.optionValue);

// Sorted by sortOrder these are 5 (AMKA), 4 (residence permit), 2 (passport), 3 (other).
const CERT_OPTIONS = [option('2', 3), option('5', 1), option('3', 4), option('4', 2)];

describe('nationalityCertOrder', () => {
  it('orderNationalityCertFields sorts by sortOrder', () => {
    const fields = [field('c', 3, 'Email'), field('a', 1, 'FirstName'), field('b', 2, 'LastName')];

    expect(ids(orderNationalityCertFields(fields))).toEqual(['a', 'b', 'c']);
  });

  it('orderNationalityCertFields moves certificate fields after Nationality', () => {
    const fields = [
      field('phone', 6, 'Phone'),
      field('certType', 2, 'TypeOfCertificate'),
      field('name', 1, 'FirstName'),
      field('nationality', 5, 'Nationality'),
      field('certNumber', 3, 'CertificationNumber'),
      field('email', 4, 'Email'),
    ];

    expect(ids(orderNationalityCertFields(fields))).toEqual([
      'name',
      'email',
      'nationality',
      'certType',
      'certNumber',
      'phone',
    ]);
  });

  it('certOptionsForNationality returns only AMKA for nationality 1', () => {
    expect(values(certOptionsForNationality('1', CERT_OPTIONS, true))).toEqual(['5']);
  });

  it('certOptionsForNationality returns 4 and 2 for nationality 2, none otherwise, and all without the pattern', () => {
    expect(values(certOptionsForNationality('2', CERT_OPTIONS, true))).toEqual(['4', '2']);
    expect(certOptionsForNationality('9', CERT_OPTIONS, true)).toEqual([]);
    expect(certOptionsForNationality(undefined, CERT_OPTIONS, true)).toEqual([]);
    expect(values(certOptionsForNationality('1', CERT_OPTIONS, false))).toEqual(['5', '4', '2', '3']);
  });
});
